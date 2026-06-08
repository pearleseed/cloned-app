import type { LoaderFunctionArgs } from "react-router-dom";
import { queryClient, queryKeys } from "../query-client";
import { contentLoader } from "@/content";
import { createListLoader, createDetailLoader } from "./loader-factory";

export const guidesLoader = createListLoader("guides");
export async function guideDetailLoader({ params }: LoaderFunctionArgs) {
  const { unique_key } = params;
  if (!unique_key) throw new Response("Not Found", { status: 404 });

  const [guides] = await Promise.all([
    queryClient.fetchQuery({
      queryKey: queryKeys.content.guides(),
      queryFn: () => contentLoader.loadGuides(),
    }),
  ]);

  const guide = guides.find((g) => g.unique_key === unique_key);
  if (!guide) throw new Response("Not Found", { status: 404 });

  return { guide, guides };
}

export const quizzesLoader = createListLoader("quizzes");
export const quizDetailLoader = createDetailLoader("quizzes");

export const trainingsLoader = createListLoader("trainings");
export async function trainingDetailLoader({ params }: LoaderFunctionArgs) {
  const { unique_key } = params;
  if (!unique_key) throw new Response("Not Found", { status: 404 });

  const [trainings, guides, quizzes] = await Promise.all([
    queryClient.fetchQuery({
      queryKey: queryKeys.content.trainings(),
      queryFn: () => contentLoader.loadTrainings(),
    }),
    queryClient.fetchQuery({
      queryKey: queryKeys.content.guides(),
      queryFn: () => contentLoader.loadGuides(),
    }),
    queryClient.fetchQuery({
      queryKey: queryKeys.content.quizzes(),
      queryFn: () => contentLoader.loadQuizzes(),
    }),
  ]);

  const training = trainings.find((t) => t.unique_key === unique_key);
  if (!training) throw new Response("Not Found", { status: 404 });

  const relatedGuides = training.related_guide_ids
    ? guides.filter((g) => training.related_guide_ids?.includes(g.unique_key))
    : [];

  const relatedQuizzes = training.related_quiz_ids
    ? quizzes.filter((q) => training.related_quiz_ids?.includes(q.unique_key))
    : [];

  return {
    training,
    trainings: trainings.filter((t) => t.status === "published").sort((a, b) => a.day - b.day),
    relatedGuides,
    relatedQuizzes,
  };
}

export async function homeLoader() {
  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: queryKeys.content.guides(),
      queryFn: () => contentLoader.loadGuides(),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.content.trainings(),
      queryFn: () => contentLoader.loadTrainings(),
    }),
    queryClient.prefetchQuery({
      queryKey: queryKeys.content.quizzes(),
      queryFn: () => contentLoader.loadQuizzes(),
    }),
  ]);
  return null;
}
