import { useEffect, useState } from "react";
import { getPlan, subscribe } from "./store.js";

/** The local action plan, kept in step across components. */
export function usePlan() {
  const [plan, setPlan] = useState(getPlan);
  useEffect(() => subscribe(setPlan), []);
  return plan;
}
