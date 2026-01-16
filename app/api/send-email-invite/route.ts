// app/api/send-email-invite/route.ts
import { NextRequest, NextResponse } from 'next/server';
import postmark from 'postmark';
import { getAuthenticatedClient } from '@/lib/supabaseServer';

export interface BookingDetails {
  bookingId: string;
  roomId: string | number;
  roomNumber: string;
  date: string;
  startTime: string;
  endTime: string;
  startDateTime?: string;
  endDateTime?: string;
  wing: string;
  floor: string | number;
  hostName?: string;
  companyName?: string;
  logoUrl?: string;
}

// Helpers
const createShareLink = (token: string) => {
  const baseUrl = process.env.APP_URL || 'https://spacebook.sarahpoulin.ca';
  return `${baseUrl}/share/booking/${token}`;
};

const createEmailBody = (booking: BookingDetails, token: string) => {
  const bookingUrl = createShareLink(token);
  const greeting = booking.hostName ? `Hey from ${booking.hostName}!` : 'Hey!';
  return [
    greeting,
    '',
    `I've booked ${booking.roomNumber} and wanted to share the details with you.`,
    '',
    `📅 Date: ${booking.date}`,
    `⏰ Time: ${booking.startTime} - ${booking.endTime}`,
    `📍 Location: ${booking.roomNumber}, ${booking.wing}, Floor ${booking.floor}`,
    '',
    `View the booking here: ${bookingUrl}`,
    '',
    `Looking forward to seeing you there!`,
    booking.companyName ? `— ${booking.companyName}` : '',
  ].join('\n');
};

const createEmailHtmlBody = (booking: BookingDetails, token: string) => {
  const bookingUrl = createShareLink(token);
  const logoHtml = booking.logoUrl
    ? `<div style="text-align:center;margin-bottom:20px;"><img src="${booking.logoUrl}" alt="${booking.companyName || ''}" style="width:120px;"/></div>`
    : '';
  const greeting = booking.hostName ? `Hey from ${booking.hostName}!` : 'Hey!';
  return `
    <div style="font-family:Arial,sans-serif; color:#333; line-height:1.6; max-width:600px; margin:auto; padding:20px; border:1px solid #eee; border-radius:10px; background-color:#f9f9f9;">
      ${logoHtml}
      <p style="font-size:18px; font-weight:bold; margin-bottom:20px;">${greeting}</p>
      <p style="font-size:16px; margin-bottom:15px;">
        I've booked <strong>${booking.roomNumber}</strong> and wanted to share the details with you.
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
        ">View Booking</a>
      </div>
      <p style="font-size:16px;">Looking forward to seeing you there!</p>
      ${booking.companyName ? `<p style="font-size:14px; color:#888; margin-top:30px;">— ${booking.companyName}</p>` : ''}
    </div>
  `;
};

// App Router handler
export async function POST(req: NextRequest) {
  try {
    const { supabase, user, error } = await getAuthenticatedClient(req);
    if (!supabase || !user) {
      return NextResponse.json(
        { message: error || 'Unauthorized' },
        { status: 401 }
      );
    }

    const { email, booking, shareToken } = (await req.json()) as {
      email: string;
      booking: BookingDetails;
      shareToken?: string;
    };

    if (!email || !booking) {
      return NextResponse.json({ message: 'Missing email or booking info' }, { status: 400 });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', user.id)
      .single();

    const senderName = profile?.full_name || user.email || 'Campus Booking';
    const fromEmail = process.env.INVITE_FROM_EMAIL || 'w0524142@nscc.ca';

    let tokenToUse = shareToken || '';
    if (tokenToUse) {
      const { data: existingShare } = await supabase
        .from('booking_shares')
        .select('token')
        .eq('token', tokenToUse)
        .eq('booking_id', booking.bookingId)
        .eq('created_by', user.id)
        .maybeSingle();

      if (!existingShare) {
        tokenToUse = '';
      }
    }

    if (!tokenToUse) {
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data: shareData, error: shareError } = await supabase
        .from('booking_shares')
        .insert({
          booking_id: booking.bookingId,
          created_by: user.id,
          expires_at: expiresAt,
        })
        .select('token')
        .single();

      if (shareError || !shareData) {
        return NextResponse.json(
          { message: shareError?.message || 'Failed to create share link' },
          { status: 500 }
        );
      }

      tokenToUse = shareData.token;
    }

    const bookingWithHost = {
      ...booking,
      hostName: senderName,
    };

    const client = new postmark.ServerClient(process.env.POSTMARK_API_KEY!);

    await client.sendEmail({
      From: `${senderName} <${fromEmail}>`,
      ReplyTo: fromEmail,
      To: email,
      Subject: `Join me in ${booking.roomNumber}!`,
      TextBody: createEmailBody(bookingWithHost, tokenToUse),
      HtmlBody: createEmailHtmlBody(bookingWithHost, tokenToUse),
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
