import config from "../../../config/config.js";
import transporter from "../../../config/mail.js";

export const sendEmail = async ({ to, subject, html }) => {
  await transporter.sendMail({
    from: `Fotility ${config.email.smtp.user}`,
    to,
    subject,
    html,
  });
};
