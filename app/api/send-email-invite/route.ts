// app/api/send-email-invite/route.ts
import { NextRequest, NextResponse } from 'next/server';
import postmark from 'postmark';
import { getAuthenticatedClient } from '@/lib/supabaseServer';

export interface BookingDetails {
  roomId: string | number;
  roomNumber: string;
  date: string;
  startTime: string;
  endTime: string;
  wing: string;
  floor: string | number;
  hostName?: string;
  companyName?: string;
  logoUrl?: string;
}

// Helpers
const createInviteLink = (booking: BookingDetails) => {
  const params = new URLSearchParams({
    roomId: String(booking.roomId),
    date: booking.date,
    startTime: booking.startTime,
    endTime: booking.endTime,
  });
  return `${process.env.APP_URL || 'https://yourdomain.com'}/bookings/new?${params.toString()}`;
};

const createEmailBody = (booking: BookingDetails) => {
  const bookingUrl = createInviteLink(booking);
  const greeting = booking.hostName ? `Hey from ${booking.hostName}!` : 'Hey!';
  return [
    greeting,
    '',
    `I've booked ${booking.roomNumber} and there's space for you to join!`,
    '',
    `📅 Date: ${booking.date}`,
    `⏰ Time: ${booking.startTime} - ${booking.endTime}`,
    `📍 Location: ${booking.roomNumber}, ${booking.wing}, Floor ${booking.floor}`,
    '',
    `Reserve the same room here: ${bookingUrl}`,
    '',
    `Looking forward to seeing you there!`,
    booking.companyName ? `— ${booking.companyName}` : '',
  ].join('\n');
};

const createEmailHtmlBody = (booking: BookingDetails) => {
  const bookingUrl = createInviteLink(booking);
  const logoHtml = booking.logoUrl
    ? `<div style="text-align:center;margin-bottom:20px;"><img src="${booking.logoUrl}" alt="${booking.companyName || ''}" style="width:120px;"/></div>`
    : '';
  const greeting = booking.hostName ? `Hey from ${booking.hostName}!` : 'Hey!';
  return `
    <div style="font-family:Arial,sans-serif; color:#333; line-height:1.6; max-width:600px; margin:auto; padding:20px; border:1px solid #eee; border-radius:10px; background-color:#f9f9f9;">
      ${logoHtml}
      <p style="font-size:18px; font-weight:bold; margin-bottom:20px;">${greeting}</p>
      <p style="font-size:16px; margin-bottom:15px;">
        I've booked <strong>${booking.roomNumber}</strong> and there's space for you to join!
      </p>
      <ul style="list-style:none; padding:0; margin-bottom:25px;">
        <li>📅 <strong>Date:</strong> ${booking.date}</li>
        <li>⏰ <strong>Time:</strong> ${booking.startTime} - ${booking.endTime}</li>
        <li>📍 <strong>Location:</strong> ${booking.roomNumber}, ${booking.wing}, Floor ${booking.floor}</li>
      </ul>
      <div style="text-align:center; margin-bottom:25px;">
        <a href="${bookingUrl}" style="
          display:inline-block;
          padding:12px 25px;
          background-color:#0070f3;
          color:#fff;
          font-weight:bold;
          font-size:16px;
          text-decoration:none;
          border-radius:6px;
        ">Reserve This Room</a>
      </div>
      <p style="font-size:16px;">Looking forward to seeing you there!</p>
      ${booking.companyName ? `<p style="font-size:14px; color:#888; margin-top:30px;">— ${booking.companyName}</p>` : ''}
    </div>
  `;
};

// App Router handler
export async function POST(req: NextRequest) {
  try {
    const { user, error } = await getAuthenticatedClient(req);
    if (!user) {
      return NextResponse.json(
        { message: error || 'Unauthorized' },
        { status: 401 }
      );
    }

    const { email, booking } = (await req.json()) as { email: string; booking: BookingDetails };

    if (!email || !booking) {
      return NextResponse.json({ message: 'Missing email or booking info' }, { status: 400 });
    }

    const client = new postmark.ServerClient(process.env.POSTMARK_API_KEY!);

    await client.sendEmail({
      From: 'w0524142@nscc.ca', // verified in Postmark
      ReplyTo: 'w0524142@nscc.ca', // optional
      To: email,
      Subject: `Join me in ${booking.roomNumber}!`,
      TextBody: createEmailBody(booking),
      HtmlBody: createEmailHtmlBody(booking),
    });

    return NextResponse.json({ message: 'Invite sent successfully' });
  } catch (err: any) {
    console.error('Postmark error:', err);

    const details =
      err?.response?.body?.Message || err?.Message || JSON.stringify(err, null, 2);

    console.error('Full error details:', details);

    return NextResponse.json(
      { message: 'Failed to send invite', details },
      { status: 500 }
    );
  }
}
