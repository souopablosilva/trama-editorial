import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { createNewsletterSubscriber, createTeamInterestLead } from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";

const emailSchema = z.string().trim().toLowerCase().email("Informe um e-mail válido.");

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  newsletter: router({
    subscribe: publicProcedure
      .input(z.object({ email: emailSchema, source: z.string().max(100).default("homepage") }))
      .mutation(({ input }) => createNewsletterSubscriber(input)),
  }),
  teams: router({
    requestContact: publicProcedure
      .input(
        z.object({
          name: z.string().trim().min(2, "Informe seu nome.").max(160),
          email: emailSchema,
          company: z.string().trim().min(2, "Informe a empresa.").max(180),
          teamSize: z.string().trim().min(1, "Selecione o tamanho do time.").max(40),
          challenge: z.string().trim().max(1500).optional(),
        })
      )
      .mutation(({ input }) => createTeamInterestLead(input)),
  }),
});

export type AppRouter = typeof appRouter;
