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

const services = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/services" }),
  schema: z.object({
    title: z.string().min(5),
    description: z.string().min(40),
    forWhom: z.string().min(30),
    what: z.string().min(50),
    process: z
      .array(z.object({ title: z.string(), detail: z.string().min(30) }))
      .min(3),
    deliverables: z.array(z.string()).min(3),
    order: z.number().int().min(1),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(5),
      description: z.string().min(35),
      clientType: z.string().min(4),
      year: z.number().int(),
      service: z.string(),
      role: z.array(z.string()).min(2),
      cover: image(),
      coverAlt: z.string().min(12),
      coverRatio: z.enum(["landscape", "wide", "portrait", "square"]),
      outcome: z.string().min(45),
      featured: z.boolean().default(false),
      order: z.number().int().min(1),
      quote: z
        .object({
          text: z.string().min(40),
          name: z.string(),
          role: z.string(),
        })
        .optional(),
    }),
});

export const collections = { articles, authors, topics, services, projects };
