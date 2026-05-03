import { Router, type IRouter } from "express";
import healthRouter from "./health";
import openaiRouter from "./openai/index";
import authRouter from "./auth";
import bankRouter from "./bank";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/openai", openaiRouter);
router.use("/auth", authRouter);
router.use(bankRouter);

export default router;
