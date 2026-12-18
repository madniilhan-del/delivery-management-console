import nodemailer from "nodemailer";
import appConfig from "../config/config.js";

// Create Gmail OAuth2 transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    type: "OAuth2",
    user: appConfig.GOOGLE_USER,
    clientId: appConfig.GOOGLE_CLIENT_ID,
    clientSecret: appConfig.GOOGLE_CLIENT_SECRET,
    refreshToken: appConfig.GOOGLE_REFRESH_TOKEN,
  },
});

// Reusable email sender
export const sendEmail = async (userEmail, subject, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"DeliveryPro" <${appConfig.GOOGLE_USER}>`,
      to: userEmail,
      subject,
      html,
    });

    console.log("Email sent successfully:", info.messageId);
  } catch (error) {
    console.error("Error sending email:", error.message);
    throw new Error("Failed to send email.");
  }
};

// Send OTP for account verification
export const sendOTP = async (userEmail, otp, type) => {
  const isVerification = type === "account_verification";

  const title = isVerification
    ? "Verify Your DeliveryPro Account"
    : "DeliveryPro Verification Code";

  const message = isVerification
    ? "Please use the following OTP to verify your DeliveryPro account."
    : "Please use the following OTP to complete your verification.";

  const html = `
    <div style="
      font-family: Arial, sans-serif;
      max-width: 500px;
      margin: auto;
      padding: 30px;
      text-align: center;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
    ">
      <h2 style="color: #2563eb;">DeliveryPro</h2>
      <h3 style="color: #111827;">${title}</h3>

      <p style="color: #4b5563; font-size: 15px; line-height: 1.6;">
        ${message}
      </p>

      <div style="
        margin: 25px auto;
        padding: 18px;
        font-size: 28px;
        font-weight: bold;
        letter-spacing: 8px;
        background: #eff6ff;
        color: #2563eb;
        border-radius: 8px;
        display: inline-block;
      ">
        ${otp}
      </div>

      <p style="color: #6b7280; font-size: 13px;">
        This OTP is valid for 5 minutes.
      </p>

      <p style="color: #9ca3af; font-size: 12px; margin-top: 25px;">
        If you did not request this code, please ignore this email.
      </p>

      <hr style="border: 0; border-top: 1px solid #e5e7eb;" />

      <p style="color: #9ca3af; font-size: 11px;">
        © ${new Date().getFullYear()} DeliveryPro. All rights reserved.
      </p>
    </div>
  `;

  await sendEmail(userEmail, title, html);
  console.log("OTP email sent successfully.");
};