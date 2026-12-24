import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { HomeHeader } from "@/components/chat/HomeHeader";
import { MessageList } from "@/components/chat/MessageList";
import { fetchAgentsApi, normalizeAgentsResponse } from "@/features/agents/agentApi";
import { logoutApi } from "@/features/auth.js";
import { agentChat, approveEmailApi, sendMessageApi } from "@/features/chat";
import {
  buildMessageWithImage,
  MAX_IMAGE_SIZE,
  normalizeAssistantReply,
  parseApprovalInterrupt,
  uploadImageToCloudinary,
} from "@/features/chatHelpers";
import { clearUser, updateCredits } from "@/redux/userSlice";

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const requestedAgentIdRef = useRef(location.state?.selectedAgentId || null);

  const [prompt, setPrompt] = useState("");
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [agentsError, setAgentsError] = useState("");
  const [messages, setMessages] = useState([]);
  const [threadId, setThreadId] = useState(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(null);
  const [approvalLoading, setApprovalLoading] = useState(false);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageDescription, setImageDescription] = useState("");

  useEffect(() => {
    let active = true;
    const fetchInitialAgents = async () => {
      try {
        const response = await fetchAgentsApi();
        const list = normalizeAgentsResponse(response);
        if (!active) return;
        setAgents(list);
        if (list.length > 0) {
          const requestedId = requestedAgentIdRef.current;
          const matched = requestedId
            ? list.find((a) => String(a._id ?? a.id) === String(requestedId))
            : null;
          setSelectedAgent((prev) => prev || matched || list[0]);
        }
      } catch (error) {
        if (active) {
          setAgentsError(error?.response?.data?.message || "Failed to load agents.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchInitialAgents();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, pendingApproval, chatLoading]);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const clearSelectedImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setSelectedImage(null);
    setImagePreview("");
    setUploadedImage(null);
    setImageDescription("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const resetConversation = () => {
    setMessages([]);
    setThreadId(null);
    setPendingApproval(null);
    setPrompt("");
    setChatError("");
    clearSelectedImage();
  };

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setChatError("");

    if (!file.type.startsWith("image/")) {
      setChatError("Please select a valid image file.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setChatError("Image must be 10 MB or smaller.");
      event.target.value = "";
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setUploadedImage(null);
  };

  const applyInterruptIfPresent = (response, agentId, fallbackThreadId) => {
    if (!response?.requiresApproval && !response?.interrupted) return false;
    const parsed = parseApprovalInterrupt(response, agentId, fallbackThreadId);
    if (!parsed) return false;

    setPendingApproval(parsed.approval);
    setMessages((previous) => [
      ...previous,
      { role: "assistant", content: parsed.promptMessage },
    ]);
    return true;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const userPrompt = prompt.trim();
    if (
      (!userPrompt && !selectedImage) ||
      chatLoading ||
      approvalLoading ||
      logoutLoading ||
      imageUploading ||
      pendingApproval
    ) {
      return;
    }

    if (userPrompt.length > 10000) {
      setChatError("Message cannot exceed 10,000 characters.");
      return;
    }

    setChatError("");
    setChatLoading(true);
    let appendedMessage = false;

    try {
      let image = uploadedImage;
      if (selectedImage && !image?.secure_url) {
        setImageUploading(true);
        try {
          image = await uploadImageToCloudinary(selectedImage);
          setUploadedImage(image);
        } finally {
          setImageUploading(false);
        }
      }

      const message = buildMessageWithImage(userPrompt, image, imageDescription);

      appendedMessage = true;
      setMessages((previous) => [
        ...previous,
        {
          role: "user",
          content: message,
          imageUrl: image?.secure_url || imagePreview || "",
        },
      ]);
      setPrompt("");

      const agentId = selectedAgent?._id ?? selectedAgent?.id;
      const response = selectedAgent
        ? await agentChat({ message, threadId, agentId })
        : await sendMessageApi({ message, threadId });

      const resolvedThreadId = response?.threadId ?? threadId;
      if (resolvedThreadId) setThreadId(resolvedThreadId);

      if (typeof response?.remainingCredits === "number") {
        dispatch(updateCredits(response.remainingCredits));
      }

      if (applyInterruptIfPresent(response, agentId, resolvedThreadId)) {
        clearSelectedImage();
        return;
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: normalizeAssistantReply(
            response?.reply ?? response?.message ?? "Done."
          ),
        },
      ]);
      clearSelectedImage();
    } catch (error) {
      if (appendedMessage) {
        setMessages((previous) => previous.slice(0, -1));
        setPrompt(userPrompt);
      }
      const errMsg =
        error?.response?.data?.message ||
        error?.message ||
        "Unable to complete the request. Please try again.";
      setChatError(errMsg);
      toast.error(errMsg);
    } finally {
      setChatLoading(false);
    }
  };

  const handleApproval = async (approved) => {
    if (!pendingApproval || approvalLoading) return;
    if (!pendingApproval.agentId || !pendingApproval.threadId) {
      setChatError(
        "Approval details are missing. Please start a new conversation."
      );
      return;
    }

    setApprovalLoading(true);
    setChatError("");
    try {
      const response = await approveEmailApi({
        agentId: pendingApproval.agentId,
        threadId: pendingApproval.threadId,
        approved,
      });

      if (typeof response?.remainingCredits === "number") {
        dispatch(updateCredits(response.remainingCredits));
      }

      if (
        applyInterruptIfPresent(
          response,
          pendingApproval.agentId,
          response?.threadId ?? pendingApproval.threadId
        )
      ) {
        return;
      }

      setPendingApproval(null);
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: normalizeAssistantReply(
            response?.reply ||
              (approved
                ? pendingApproval.type === "instagram"
                  ? "Instagram publish workflow resumed. Verify the publish result above."
                  : "Approval process complete. Verify the action status."
                : "Action rejected. Nothing was executed.")
          ),
        },
      ]);
    } catch (error) {
      const errMsg =
        error?.response?.data?.message ||
        error?.message ||
        "Approval process failed. Please try again.";
      setChatError(errMsg);
      toast.error(errMsg);
    } finally {
      setApprovalLoading(false);
    }
  };

  const handleNewChat = () => {
    if (chatLoading || approvalLoading) return;
    resetConversation();
  };

  const handleSelectAgent = (agent) => {
    setSelectedAgent(agent);
    resetConversation();
  };

  const handleLogout = async () => {
    if (logoutLoading) return;
    try {
      setLogoutLoading(true);
      setChatError("");
      await logoutApi();
      dispatch(clearUser());
      navigate("/login", { replace: true });
    } catch (error) {
      const msg =
        error?.response?.data?.message || "Logout failed. Please try again.";
      setChatError(msg);
      toast.error(msg);
    } finally {
      setLogoutLoading(false);
    }
  };

  const isBusy =
    chatLoading || approvalLoading || logoutLoading || imageUploading;

  return (
    <AppShell
      fullHeight
      onNewChat={handleNewChat}
      onLogout={handleLogout}
      logoutLoading={logoutLoading}
      headerContent={
        <HomeHeader
          selectedAgent={selectedAgent}
          agentsLoading={loading}
          hasMessages={messages.length > 0}
          isBusy={isBusy}
          onNewChat={handleNewChat}
        />
      }
    >
      <main className="flex min-h-0 flex-1 flex-col">
        <MessageList
          messages={messages}
          selectedAgent={selectedAgent}
          pendingApproval={pendingApproval}
          approvalLoading={approvalLoading}
          onApprove={handleApproval}
          chatLoading={chatLoading}
          imageUploading={imageUploading}
          error={chatError || agentsError}
          onDismissError={() => {
            setChatError("");
            setAgentsError("");
          }}
          onSelectStarterPrompt={(starter) => setPrompt(starter)}
          messagesEndRef={messagesEndRef}
        />

        <ChatComposer
          prompt={prompt}
          onPromptChange={setPrompt}
          onSubmit={handleSubmit}
          isBusy={isBusy}
          hasPendingApproval={Boolean(pendingApproval)}
          fileInputRef={fileInputRef}
          selectedImage={selectedImage}
          imagePreview={imagePreview}
          uploadedImage={uploadedImage}
          imageDescription={imageDescription}
          onImageDescriptionChange={setImageDescription}
          onImageSelect={handleImageSelect}
          onClearImage={clearSelectedImage}
          agents={agents}
          agentsLoading={loading}
          selectedAgent={selectedAgent}
          onSelectAgent={handleSelectAgent}
        />
      </main>
    </AppShell>
  );
}
