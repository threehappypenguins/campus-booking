import type { NextApiRequest, NextApiResponse } from 'next';
import { getPublicAvailabilityResponse } from '@/lib/publicAvailability';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ success: false, message: 'Method not allowed' });
    return;
  }

  const { status, body } = await getPublicAvailabilityResponse({
    roomId: typeof req.query.roomId === 'string' ? req.query.roomId : null,
    date: typeof req.query.date === 'string' ? req.query.date : null,
    startTime: typeof req.query.startTime === 'string' ? req.query.startTime : null,
    endTime: typeof req.query.endTime === 'string' ? req.query.endTime : null,
  });

  res.status(status).json(body);
}
