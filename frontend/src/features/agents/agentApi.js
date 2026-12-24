import api from "@/api";

export const normalizeAgentsResponse = (response) => {
  const agentList = Array.isArray(response)
    ? response
    : response?.agents ?? response?.data?.agents ?? response?.data ?? [];

  return Array.isArray(agentList) ? agentList : [];
};

export const fetchAgentsApi = async () => {
  const response = await api.get("/api/agents");
  return response.data;
};

export const createAgentApi = async (agentData) => {
  const response = await api.post("/api/agents", agentData);
  return response.data;
};

export const deleteAgentApi = async (agentId) => {
  const response = await api.delete(`/api/agents/${agentId}`);
  return response.data;
};
