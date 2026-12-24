// config/langgraph-checkpointer.js

import { MongoClient } from "mongodb";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";

let mongoClient;
let checkpointerPromise;

export const getCheckpointer = async () => {
  if (!checkpointerPromise) {
    checkpointerPromise = (async () => {
      if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is not configured.");
      }

      mongoClient = new MongoClient(process.env.MONGODB_URI);
      await mongoClient.connect();

      return new MongoDBSaver({
        client: mongoClient,
      });
    })().catch((error) => {
      checkpointerPromise = undefined;
      throw error;
    });
  }

  return checkpointerPromise;
};