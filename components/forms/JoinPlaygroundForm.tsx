"use client";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { api } from "@/convex/_generated/api";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { useUsername } from "@/hooks/useUsername";
import { errorMessage, getPlayerToken } from "@/lib/player";

const formSchema = z.object({
  code: z.string().min(1, "Code is required"),
});

export default function JoinPlaygroundForm() {
  const { username } = useUsername();
  const router = useRouter();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      code: "",
    },
  });

  const joinPlayground = useMutation(api.playground.joinPlayground);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!username) {
      toast.error("Username is required");
      return;
    }

    try {
      await toast.promise(
        joinPlayground({
          username: username,
          token: getPlayerToken(),
          code: values.code.trim().toUpperCase(),
        }),
        {
          loading: "Joining playground..",
          success: "Playground joined successfully",
          error: (error) => errorMessage(error, "Failed to join playground"),
        },
      );

      // Navigate to the playground - the page will detect dummy mode from the database
      router.push(`/playground/${values.code.trim().toUpperCase()}`);
    } catch (error) {
      console.error("Error joining playground:", error);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="code"
          render={({ field }) => (
            <FormItem className="gap-2.5">
              <FormLabel className="text-lg font-semibold">Room code</FormLabel>
              <FormControl>
                <input
                  {...field}
                  placeholder="ABC123"
                  maxLength={8}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  disabled={form.formState.isSubmitting}
                  className="border-selected focus-visible:outline-ring/40 placeholder:text-muted-foreground/45 h-24 w-full rounded-2xl border-[3px] px-3 text-center text-4xl font-extrabold tracking-[0.12em] uppercase focus-visible:outline-4 sm:text-5xl"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <button
          type="submit"
          className="cta w-full"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? "Joining..." : "Join"}
        </button>
      </form>
    </Form>
  );
}
