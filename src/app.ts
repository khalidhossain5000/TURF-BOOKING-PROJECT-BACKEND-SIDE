import express, { Application } from "express"
import cors from "cors"
import cookieParser from "cookie-parser"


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



//default get api
app.get("/", (req, res) => {
    res.send("Hello, This is movie mania bd server");
});




export default app