import express, { Application } from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import { bookingRoutes } from "./app/modules/booking/booking.router"
import { paymentRoutes } from "./app/modules/payment/payment.router"
import { turfRoutes } from "./app/modules/turf/turf.router"
import { notFound } from "./app/middleware/notFound"
import { authRoutes } from "./app/modules/auth/auth.router"


const app:Application=express()

//cors setup

app.use(cors({
    origin:"",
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



//default get api
app.get("/", (req, res) => {
    res.send("Hello, This is movie mania bd server");
});


app.use(notFound);


export default app