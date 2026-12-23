import express, { Application } from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import bookingRouter from "./app/modules/booking/booking.router"
import paymentRouter from "./app/modules/payment/payment.router"
import turfRouter from "./app/modules/turf/turf.router"
import userRouter from "./app/modules/user/user.router"
import { notFound } from "./app/middleware/notFound"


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

app.use("/api/v1/bookings", bookingRouter);
app.use("/api/v1/payments", paymentRouter);
app.use("/api/v1/turfs", turfRouter);
app.use("/api/v1/users", userRouter);



//default get api
app.get("/", (req, res) => {
    res.send("Hello, This is movie mania bd server");
});


app.use(notFound);


export default app