const express = require("express");
const cors = require("cors");

const cutoffRoutes = require("./routes/cutoffRoutes");
const cutoffController = require("./controllers/cutoffController");
const recommendationRoutes = require("./routes/recommendationRoutes");
const app = express();

const PORT = 5001;

// Middleware
app.use(cors());
app.use(express.json());
// API routes
app.use("/api", cutoffRoutes);
app.use("/api", recommendationRoutes);
// Home route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "CollegeCompass API is running"
    });
});

// API routes
app.use("/api", cutoffRoutes);

// Unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
});

// Start server after loading CSV
async function startServer() {
    try {
        await cutoffController.loadData();

        const server = app.listen(PORT, "127.0.0.1", () => {
            console.log("--------------------------------");
            console.log("CollegeCompass API Started");
            console.log(`Server: http://127.0.0.1:${PORT}`);
            console.log("--------------------------------");
        });

        server.on("error", (error) => {
            console.error("Server startup error:", error.message);
        });

    } catch (error) {
        console.error("Dataset loading failed:", error.message);
        process.exit(1);
    }
}

startServer();