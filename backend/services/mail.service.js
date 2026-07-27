import transporter from "../config/mail.js";

export const sendEmail = async ({ to, subject, html }) => {
  await transporter.sendMail({
    from: `Fotility ${process.env.MAIL_USER}`,
    to,
    subject,
    html,
  });
};
