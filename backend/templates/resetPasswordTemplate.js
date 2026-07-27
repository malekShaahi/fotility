export const resetPasswordTemplate = (link) => `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Password Reset</title>
</head>

<body style="margin:0;padding:40px 0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;">

<table width="100%" cellpadding="0" cellspacing="0">
<tr>
<td align="center">

<table width="600" cellpadding="0" cellspacing="0"
style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 10px 35px rgba(0,0,0,.08);">

<tr>
<td style="background:#2563eb;padding:40px;text-align:center;">
<h1 style="margin:0;color:#ffffff;font-size:30px;">
⚽ Football App
</h1>
<p style="margin:12px 0 0;color:#dbeafe;font-size:16px;">
Password Reset Request
</p>
</td>
</tr>

<tr>
<td style="padding:40px;">

<h2 style="margin:0;color:#111827;">
Reset your password
</h2>

<p style="margin:20px 0;color:#4b5563;line-height:1.8;">
We received a request to reset the password for your account.
Click the button below to create a new password.
</p>

<div style="text-align:center;margin:40px 0;">
<a href="${link}"
style="
display:inline-block;
padding:16px 38px;
background:#2563eb;
color:#ffffff;
text-decoration:none;
border-radius:8px;
font-weight:bold;
font-size:16px;">
Reset Password
</a>
</div>

<p style="color:#6b7280;font-size:14px;line-height:1.7;">
This link will expire in
<strong>15 minutes</strong>.
</p>

<p style="color:#6b7280;font-size:14px;line-height:1.7;">
If you didn't request a password reset,
you can safely ignore this email.
Your password will remain unchanged.
</p>

<hr style="border:none;border-top:1px solid #e5e7eb;margin:35px 0;">

<p style="font-size:13px;color:#9ca3af;">
If the button doesn't work, copy and paste this link into your browser:
</p>

<p style="word-break:break-all;font-size:13px;color:#2563eb;">
${link}
</p>

</td>
</tr>

<tr>
<td style="background:#f9fafb;padding:25px;text-align:center;">
<p style="margin:0;color:#9ca3af;font-size:13px;">
© ${new Date().getFullYear()} Football App. All rights reserved.
</p>
</td>
</tr>

</table>

</td>
</tr>
</table>

</body>
</html>
`;
