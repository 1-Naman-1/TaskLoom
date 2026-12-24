import { randomUUID } from "node:crypto";
import { HumanMessage } from "@langchain/core/messages";
import { getChatGraph } from "../services/chatGraph.service.js";
import { deductCredits } from "../utils/deductCredits.js";
import {
  isValidThreadId,
  sendInsufficientCredits,
  validateChatMessage,
} from "../utils/chatValidation.js";

const CHAT_CREDIT_COST = 5;

export const chatWithAI = async (req, res) => {
  try {
    const { message, threadId } = req.body || {};

    const messageError = validateChatMessage(message);
    if (messageError) {
      return res.status(400).json({
        success: false,
        message: messageError,
      });
    }

    if (threadId !== undefined && !isValidThreadId(threadId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid threadId.",
      });
    }

    if ((req.user?.credits ?? 0) < CHAT_CREDIT_COST) {
      return sendInsufficientCredits(res);
    }

    const conversationId = threadId?.trim() || randomUUID();

    // Isolate conversation memory by authenticated user.
    const scopedThreadId = `${req.user._id}:${conversationId}`;

    const graph = await getChatGraph();

    const result = await graph.invoke(
      {
        messages: [
          new HumanMessage(message.trim()),
        ],
      },
      {
        configurable: {
          thread_id: scopedThreadId,
        },
      }
    );

    const creditResult = await deductCredits({
      userId: req.user._id,
      credits: CHAT_CREDIT_COST,
    });

    const lastMessage = result?.messages?.at(-1);
    const reply =
      typeof lastMessage?.content === "string"
        ? lastMessage.content
        : lastMessage?.content != null
          ? JSON.stringify(lastMessage.content)
          : "";

    return res.status(200).json({
      success: true,
      data: {
        threadId: conversationId,
        reply,
        remainingCredits: creditResult.remainingCredits,
      },
    });
  } catch (error) {
    console.error("Normal chat error:", error);

    if (error.message === "Insufficient credits") {
      return sendInsufficientCredits(res);
    }

    return res.status(502).json({
      success: false,
      message: "Unable to generate an AI response.",
    });
  }
};