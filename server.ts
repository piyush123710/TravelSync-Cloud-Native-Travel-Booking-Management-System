import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { catalogEngine } from './src/server/syntheticCatalog.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json());

  // Measure real server execution latency for API routes
  app.use('/api', (req, res, next) => {
    const startNs = process.hrtime.bigint();
    const originalJson = res.json.bind(res);
    res.json = (body: unknown) => {
      const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
      if (!res.headersSent) {
        res.setHeader('X-Response-Time-Ms', elapsedMs.toFixed(2));
      }
      return originalJson(body);
    };
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'TravelSync API',
      totalCatalogRecords: 15480,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/catalog/bookings', (req, res) => {
    const result = catalogEngine.query({
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 20,
      search: typeof req.query.search === 'string' ? req.query.search : '',
      status: typeof req.query.status === 'string' ? req.query.status : 'All',
      serviceType: typeof req.query.serviceType === 'string' ? req.query.serviceType : 'All',
      hub: typeof req.query.hub === 'string' ? req.query.hub : 'ALL',
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : 'pnrCode',
      sortDir: typeof req.query.sortDir === 'string' ? req.query.sortDir : 'desc',
    });
    res.json(result);
  });

  app.get('/api/catalog/bookings/:pnr', (req, res) => {
    const record = catalogEngine.getByPnr(req.params.pnr);
    if (!record) {
      res.status(404).json({ error: `Booking ${req.params.pnr} not found` });
      return;
    }
    res.json(record);
  });

  app.get('/api/catalog/stats', (_req, res) => {
    res.json(catalogEngine.getStats());
  });

  app.get('/api/catalog/export.csv', (req, res) => {
    const result = catalogEngine.query({
      page: 1,
      pageSize: 100,
      search: typeof req.query.search === 'string' ? req.query.search : '',
      status: typeof req.query.status === 'string' ? req.query.status : 'All',
      serviceType: typeof req.query.serviceType === 'string' ? req.query.serviceType : 'All',
      hub: typeof req.query.hub === 'string' ? req.query.hub : 'ALL',
    });

    const header = [
      'PNR',
      'Customer',
      'Email',
      'LoyaltyTier',
      'ServiceType',
      'Origin',
      'Destination',
      'CarrierOrProperty',
      'DepartureDate',
      'ReturnDate',
      'Passengers',
      'Amount',
      'Currency',
      'Status',
    ].join(',');

    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = result.items.map((item) =>
      [
        item.pnrCode,
        item.customerName,
        item.customerEmail,
        item.loyaltyTier,
        item.serviceType,
        `${item.originCode} (${item.originCity})`,
        `${item.destinationCode} (${item.destinationCity})`,
        item.carrierOrProperty,
        item.departureDate,
        item.returnDate,
        item.passengers,
        (item.totalAmountCents / 100).toFixed(2),
        item.currency,
        item.status,
      ]
        .map(escapeCsv)
        .join(',')
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="travelsync-bookings.csv"');
    res.send([header, ...rows].join('\n'));
  });

  app.get('/api/routes/featured', (_req, res) => {
    res.json({ routes: catalogEngine.getFeaturedRoutes() });
  });

  app.get('/api/events', (_req, res) => {
    res.json({ events: catalogEngine.listEvents() });
  });

  app.post('/api/events', (req, res) => {
    const { eventType, pnrCode, summary, actor } = req.body ?? {};
    const allowed = [
      'BookingCreated',
      'ReservationConfirmed',
      'CheckInCompleted',
      'ItineraryUpdated',
      'ReservationCancelled',
    ];
    if (
      typeof eventType !== 'string' ||
      !allowed.includes(eventType) ||
      typeof pnrCode !== 'string' ||
      !pnrCode.trim() ||
      typeof summary !== 'string' ||
      !summary.trim()
    ) {
      res.status(400).json({ error: 'Invalid event payload' });
      return;
    }

    const created = catalogEngine.addEvent({
      eventType: eventType as 'BookingCreated',
      pnrCode: pnrCode.trim().slice(0, 20),
      summary: summary.trim().slice(0, 200),
      actor: typeof actor === 'string' && actor.trim() ? actor.trim().slice(0, 80) : 'TravelSync User',
    });
    res.status(201).json(created);
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`TravelSync server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TravelSync server:', err);
  process.exit(1);
});
