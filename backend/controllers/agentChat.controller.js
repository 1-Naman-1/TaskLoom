import mongoose from "mongoose";

import {
  runAgentGraph,
  resumeAgentGraph,
} from "../services/agentGraph.service.js";

import Agent from "../models/agent.model.js";
import { deductCredits } from "../utils/deductCredits.js";
import {
  isValidThreadId,
  sendInsufficientCredits,
  validateChatMessage,
} from "../utils/chatValidation.js";

const AGENT_CHAT_CREDIT_COST = 10;
const AGENT_APPROVAL_CREDIT_COST = 15;

const getScopedThreadId = ({ userId, agentId, threadId }) =>
  [userId.toString(), agentId.toString(), threadId].join(":");

const requireAuthUserId = (req, res) => {
  const userId = req.user?._id?.toString();
  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return null;
  }
  return userId;
};

const findActiveAgentOrSendError = async (agentId, userId, res) => {
  const agent = await Agent.findOne({
    _id: agentId,
    userId,
    isActive: true,
  });

  if (!agent) {
    res.status(404).json({
      success: false,
      message: "Active agent not found.",
    });
    return null;
  }

  return agent;
};

const handleAgentChatError = (res, error, status, fallbackMessage) => {
  console.error("Agent controller error:", error.message);

  if (error.message === "Insufficient credits") {
    return sendInsufficientCredits(res);
  }

  return res.status(status).json({
    success: false,
    message: fallbackMessage,
  });
};

export const chatWithAgent = async (req, res) => {
  try {
    const userId = requireAuthUserId(req, res);
    if (!userId) return;

    const { agentId, message, threadId } = req.body || {};

    if (!mongoose.isValidObjectId(agentId)) {
      return res.status(400).json({
        success: false,
        message: "A valid agentId is required.",
      });
    }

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

    if ((req.user?.credits ?? 0) < AGENT_CHAT_CREDIT_COST) {
      return sendInsufficientCredits(res);
    }

    const agent = await findActiveAgentOrSendError(agentId, userId, res);
    if (!agent) return;

    const conversationId =
      threadId?.trim() || new mongoose.Types.ObjectId().toString();

    const result = await runAgentGraph({
      agent,
      message: message.trim(),
      threadId: getScopedThreadId({
        userId,
        agentId: agent._id,
        threadId: conversationId,
      }),
      userId,
    });

    if (result.interrupted) {
      return res.status(202).json({
        success: true,
        data: {
          agentId: agent._id,
          agentName: agent.name,
          threadId: conversationId,
          requiresApproval: true,
          interrupts: result.interrupts,
        },
      });
    }

    const creditResult = await deductCredits({
      userId,
      credits: AGENT_CHAT_CREDIT_COST,
    });

    return res.status(200).json({
      success: true,
      data: {
        agentId: agent._id,
        agentName: agent.name,
        threadId: conversationId,
        requiresApproval: false,
        reply: result.reply,
        model: result.model,
        remainingCredits: creditResult.remainingCredits,
      },
    });
  } catch (error) {
    return handleAgentChatError(
      res,
      error,
      502,
      "Unable to generate an AI response. Please try again."
    );
  }
};

export const approveEmail = async (req, res) => {
  try {
    const userId = requireAuthUserId(req, res);
    if (!userId) return;

    const { agentId, threadId, approved } = req.body || {};

    if (!mongoose.isValidObjectId(agentId)) {
      return res.status(400).json({
        success: false,
        message: "A valid agentId is required.",
      });
    }

    if (!isValidThreadId(threadId)) {
      return res.status(400).json({
        success: false,
        message: "A valid threadId is required.",
      });
    }

    if (typeof approved !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "approved must be a boolean.",
      });
    }

    if (approved && (req.user?.credits ?? 0) < AGENT_APPROVAL_CREDIT_COST) {
      return sendInsufficientCredits(res);
    }

    const agent = await findActiveAgentOrSendError(agentId, userId, res);
    if (!agent) return;

    const trimmedThreadId = threadId.trim();

    const result = await resumeAgentGraph({
      agent,
      threadId: getScopedThreadId({
        userId,
        agentId: agent._id,
        threadId: trimmedThreadId,
      }),
      userId,
      approved,
    });

    if (result.interrupted) {
      return res.status(202).json({
        success: true,
        data: {
          agentId: agent._id,
          threadId: trimmedThreadId,
          requiresApproval: true,
          interrupts: result.interrupts,
        },
      });
    }

    let remainingCredits = req.user.credits;
    if (approved) {
      const creditResult = await deductCredits({
        userId,
        credits: AGENT_APPROVAL_CREDIT_COST,
      });
      remainingCredits = creditResult.remainingCredits;
    }

    return res.status(200).json({
      success: true,
      data: {
        agentId: agent._id,
        threadId: trimmedThreadId,
        requiresApproval: false,
        reply: result.reply,
        model: result.model,
        remainingCredits,
      },
    });
  } catch (error) {
    return handleAgentChatError(
      res,
      error,
      500,
      "Unable to process approval. Please try again."
    );
  }
};
