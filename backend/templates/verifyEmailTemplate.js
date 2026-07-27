const verifyEmailTemplate = (link) => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Verify Your Email</title>
</head>

<body style="margin:0;padding:0;background:#f5f7fb;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:40px 20px;">

        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.08);">

          <tr>
            <td style="background:#2563eb;padding:30px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:28px;">
                Verify Your Email
              </h1>
            </td>
          </tr>

          <tr>
            <td style="padding:40px 35px;color:#333;">

              <h2 style="margin-top:0;">
                Welcome to Fotility 👋
              </h2>

              <p style="font-size:16px;line-height:1.8;">
                Thanks for creating your account.
                Please verify your email address by clicking the button below.
              </p>

              <div style="text-align:center;margin:40px 0;">
                <a
                  href="${link}"
                  style="
                    background:#2563eb;
                    color:#ffffff;
                    text-decoration:none;
                    padding:15px 35px;
                    border-radius:8px;
                    display:inline-block;
                    font-size:16px;
                    font-weight:bold;
                  "
                >
                  Verify Email
                </a>
              </div>

              <p style="font-size:15px;color:#666;line-height:1.8;">
                This verification link will expire in <strong>15 minutes</strong>.
              </p>

              <p style="font-size:15px;color:#666;line-height:1.8;">
                If you didn't create an account, you can safely ignore this email.
              </p>

              <hr style="border:none;border-top:1px solid #eee;margin:35px 0;">

              <p style="font-size:13px;color:#999;word-break:break-all;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>

              <p style="font-size:13px;color:#2563eb;word-break:break-all;">
                ${link}
              </p>

            </td>
          </tr>

          <tr>
            <td style="background:#f8f8f8;padding:20px;text-align:center;font-size:13px;color:#888;">
              © ${new Date().getFullYear()} Fotility. All rights reserved.
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>
</body>
</html>
`;
};

export default verifyEmailTemplate;
