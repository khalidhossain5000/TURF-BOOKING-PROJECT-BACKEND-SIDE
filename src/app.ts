import express, { Application } from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import { bookingRoutes } from "./app/modules/booking/booking.route"
import { paymentRoutes } from "./app/modules/payment/payment.route"
import { turfRoutes } from "./app/modules/turf/turf.route"
import { notFound } from "./app/middleware/notFound"
import { authRoutes } from "./app/modules/auth/auth.route"
import { globalErrorHandler } from "./app/middleware/globalError"
import { analyticsRoutes } from "./app/modules/analytics/analytics.route"
import config from "./app/config"


const app:Application=express()

//cors setup

app.use(cors({
    origin: config.cors_url,
    credentials:true
}))

//default middleware setup

app.use(express.json());   
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));


app.use("/api/v1/bookings", bookingRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/turfs", turfRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/analytics", analyticsRoutes);



//default get api
app.get("/", (req, res) => {
    res.send("Welcome to Turf Project Server");
});


app.use(notFound);
app.use(globalErrorHandler)

export default app