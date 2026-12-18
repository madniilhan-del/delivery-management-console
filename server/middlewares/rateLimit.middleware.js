import {rateLimit} from "express-rate-limit"
import { success } from "zod"

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10, // Limit each IP to 10 requests per windowMs
  standardHeaders:"draft-8",
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers

  message: {
    success:false,
    message:"Too many requests from this IP, please try again after 15 minutes"
  }


})

