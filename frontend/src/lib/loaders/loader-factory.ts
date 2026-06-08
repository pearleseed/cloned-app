/**
 * Generic Content Loader Factory
 * Creates list and detail loaders for content types with standard patterns
 */

import type { LoaderFunctionArgs } from "react-router-dom";
import { queryClient, queryKeys } from "../query-client";
import { contentLoader } from "@/content";

type ContentKey = "guides" | "quizzes" | "trainings";

const LOADER_MAP: Record<
  ContentKey,
  {
    queryKey: () => readonly unknown[];
    loadFn: () => Promise<unknown[]>;
    singular: string;
  }
> = {
  guides: {
    queryKey: () => queryKeys.content.guides(),
    loadFn: () => contentLoader.loadGuides(),
    singular: "guide",
  },
  quizzes: {
    queryKey: () => queryKeys.content.quizzes(),
    loadFn: () => contentLoader.loadQuizzes(),
    singular: "quiz",
  },
  trainings: {
    queryKey: () => queryKeys.content.trainings(),
    loadFn: () => contentLoader.loadTrainings(),
    singular: "training",
  },
};

export function createListLoader(key: ContentKey) {
  const { queryKey, loadFn } = LOADER_MAP[key];
  return async () => {
    return queryClient.fetchQuery({
      queryKey: queryKey(),
      queryFn: loadFn,
    });
  };
}

/** O(1) lookup methods on contentLoader (used after load populates cache) */
const GET_BY_KEY: Record<ContentKey, (key: string) => unknown> = {
  guides: (k) => contentLoader.getGuideByUniqueKey(k),
  quizzes: (k) => contentLoader.getQuizByUniqueKey(k),
  trainings: (k) => contentLoader.getTrainingByUniqueKey(k),
};

export function createDetailLoader(key: ContentKey) {
  const { queryKey, loadFn, singular } = LOADER_MAP[key];
  const getByKey = GET_BY_KEY[key];
  return async ({ params }: LoaderFunctionArgs) => {
    const { unique_key } = params;
    if (!unique_key) throw new Response("Not Found", { status: 404 });

    await queryClient.fetchQuery({
      queryKey: queryKey(),
      queryFn: loadFn,
    });

    const item = getByKey(unique_key);
    if (!item) throw new Response("Not Found", { status: 404 });
    return { [singular]: item };
  };
}
