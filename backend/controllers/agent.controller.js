import mongoose from "mongoose";
import Agent from "../models/agent.model.js";

const SUPPORTED_MODELS = new Set([
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
]);

const validateAgentPayload = (body, { isUpdate = false } = {}) => {
  if (!body || typeof body !== "object") {
    return { error: "Request body must be a JSON object." };
  }

  if (isUpdate && body.provider !== undefined) {
    return { error: "Provider cannot be changed through this endpoint." };
  }

  const data = {};

  if (!isUpdate || body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      return {
        error: isUpdate
          ? "Agent name cannot be empty."
          : "Agent name and instructions are required.",
      };
    }
    if (body.name.trim().length > 100) {
      return { error: "Agent name cannot exceed 100 characters." };
    }
    data.name = body.name.trim();
  }

  if (!isUpdate || body.instructions !== undefined) {
    if (typeof body.instructions !== "string" || !body.instructions.trim()) {
      return {
        error: isUpdate
          ? "Agent instructions cannot be empty."
          : "Agent name and instructions are required.",
      };
    }
    data.instructions = body.instructions.trim();
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string") {
      return { error: "Description must be a string." };
    }
    const trimmedDesc = body.description.trim();
    if (trimmedDesc.length > 500) {
      return { error: "Description cannot exceed 500 characters." };
    }
    data.description = trimmedDesc;
  }

  if (body.model !== undefined) {
    if (typeof body.model !== "string" || !SUPPORTED_MODELS.has(body.model)) {
      return { error: "Unsupported AI model selected." };
    }
    data.model = body.model;
  }

  if (body.temperature !== undefined) {
    if (
      typeof body.temperature !== "number" ||
      !Number.isFinite(body.temperature) ||
      body.temperature < 0 ||
      body.temperature > 2
    ) {
      return { error: "Temperature must be a number between 0 and 2." };
    }
    data.temperature = body.temperature;
  }

  if (body.tools !== undefined) {
    if (
      !Array.isArray(body.tools) ||
      body.tools.some((tool) => typeof tool !== "string" || !tool.trim())
    ) {
      return { error: "Tools must be an array of valid tool IDs." };
    }
    data.tools = [...new Set(body.tools.map((tool) => tool.trim()))];
  }

  if (isUpdate && body.knowledgeBases !== undefined) {
    if (
      !Array.isArray(body.knowledgeBases) ||
      body.knowledgeBases.some((kbId) => !mongoose.isValidObjectId(kbId))
    ) {
      return { error: "knowledgeBases must contain valid IDs." };
    }
    data.knowledgeBases = body.knowledgeBases;
  }

  if (isUpdate && body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") {
      return { error: "isActive must be a boolean." };
    }
    data.isActive = body.isActive;
  }

  return { data };
};

const ensureValidAgentId = (id, res) => {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid agent ID.",
    });
    return false;
  }
  return true;
};

const handleAgentWriteError = (res, error, logLabel, fallbackMessage) => {
  console.error(`${logLabel}:`, error);

  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

// POST /api/agents
// Create a new agent
export const createAgent = async (req, res) => {
  try {
    const { data, error } = validateAgentPayload(req.body, { isUpdate: false });

    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    const agent = await Agent.create({
      userId: req.user._id,
      ...data,
    });

    return res.status(201).json({
      success: true,
      message: "Agent created successfully.",
      agent,
    });
  } catch (error) {
    return handleAgentWriteError(
      res,
      error,
      "Create agent error",
      "Failed to create agent."
    );
  }
};

// GET /api/agents
// Get all agents belonging to the logged-in user
export const getAgents = async (req, res) => {
  try {
    const agents = await Agent.find({
      userId: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: agents.length,
      agents,
    });
  } catch (error) {
    console.error("Get agents error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch agents.",
    });
  }
};

// GET /api/agents/:id
// Get a single agent
export const getAgentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ensureValidAgentId(id, res)) return;

    const agent = await Agent.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found.",
      });
    }

    return res.status(200).json({
      success: true,
      agent,
    });
  } catch (error) {
    console.error("Get agent error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch agent.",
    });
  }
};

// PUT /api/agents/:id
// Update an existing agent
export const updateAgent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ensureValidAgentId(id, res)) return;

    const { data: updates, error } = validateAgentPayload(req.body, {
      isUpdate: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    const agent = await Agent.findOneAndUpdate(
      {
        _id: id,
        userId: req.user._id,
      },
      { $set: updates },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Agent updated successfully.",
      agent,
    });
  } catch (error) {
    return handleAgentWriteError(
      res,
      error,
      "Update agent error",
      "Failed to update agent."
    );
  }
};

// DELETE /api/agents/:id
// Delete an agent
export const deleteAgent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ensureValidAgentId(id, res)) return;

    const agent = await Agent.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Agent deleted successfully.",
    });
  } catch (error) {
    console.error("Delete agent error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete agent.",
    });
  }
};