import express from "express";
import cors from "cors";
import seriesRouter from "./routes/series.js";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.use("/api/series", seriesRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
