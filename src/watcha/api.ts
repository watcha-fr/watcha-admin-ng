// Calls to the Watcha admin servlets of Synapse, through Ketesa's authenticated jsonClient.

import { HttpError } from "react-admin";

import { jsonClient } from "../providers/http";

export const watchaUrl = (path: string) => `${localStorage.getItem("base_url") || ""}${path}`;

export const watchaGet = async <T>(path: string): Promise<T> => (await jsonClient(watchaUrl(path))).json as T;

export const watchaPost = async (path: string, body: unknown) =>
  jsonClient(watchaUrl(path), { method: "POST", body: JSON.stringify(body) });

// Synapse answers 404 M_UNRECOGNIZED for a servlet absent from the deployed wheel.
export const isModuleMissing = (error: unknown) =>
  error instanceof HttpError && (error.status === 404 || error.status === 405);

export type LoadState = "loading" | "ready" | "missing" | "error";
