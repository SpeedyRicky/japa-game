"use client";
import { useEffect } from "react";
import { watchErrors } from "./errors";

/** Starts the error logging (app/launch/errors.ts). */
export function ErrorWatch() {
  useEffect(watchErrors, []);
  return null;
}
