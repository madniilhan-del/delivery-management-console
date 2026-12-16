import nodemailer from "nodemailer";
import appConfig from "../config/config.js";

const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth:{
    type: "OAuth2",
    user:appConfig.EMAIL_USER,
  }
})