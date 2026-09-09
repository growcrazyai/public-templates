import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const articles = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/articles" }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(8),
        description: z.string().min(30),
        summary: z.string().min(45),
        publishedAt: z.coerce.date(),
        updatedAt: z.coerce.date().optional(),
        author: z.string(),
        topics: z.array(z.string()).min(1),
        cover: image().optional(),
        coverAlt: z.string().min(12).optional(),
        coverRatio: z
          .enum(["landscape", "wide", "portrait", "square"])
          .default("landscape"),
        coverPosition: z.string().default("50% 50%"),
        draft: z.boolean().default(false),
        canonical: z.string().url().optional(),
        featured: z.boolean().default(false),
      })
      .refine((value) => Boolean(value.cover) === Boolean(value.coverAlt), {
        message: "cover and coverAlt must be provided together",
      }),
});

const authors = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/authors" }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      role: z.string(),
      bio: z.string().min(30),
      avatar: image(),
      avatarAlt: z.string().min(12),
    }),
});

const topics = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/topics" }),
  schema: z.object({
    title: z.string(),
    description: z.string().min(30),
    accent: z.enum(["moss", "clay", "river"]),
  }),
});

const docs = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/docs" }),
  schema: z
    .object({
      title: z.string().min(6),
      description: z.string().min(30),
      summary: z.string().min(45),
      section: z.enum([
        "getting-started",
        "guides",
        "reference",
        "troubleshooting",
      ]),
      order: z.number().int().min(1),
      updatedAt: z.coerce.date(),
      faq: z
        .array(
          z.object({
            question: z.string().min(10),
            answer: z.string().min(30),
          }),
        )
        .min(2)
        .optional(),
    })
    .superRefine((value, context) => {
      if (value.section === "troubleshooting" && !value.faq)
        context.addIssue({
          code: "custom",
          path: ["faq"],
          message: "Troubleshooting docs require FAQ entries.",
        });
    }),
});

export const collections = { articles, authors, topics, docs };
