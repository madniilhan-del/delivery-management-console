import bcrypt from "bcrypt";
import jwt from "jsonwebtoken"
import crypto from "crypto"
import User from "../models/user.model.js";
import Session from "../models/session.model.js"
import EmailVerification from "../models/emailverify.model.js";
import PasswordReset from "../models/resetPass.model.js";
import appConfig from "../config/config.js";





