"use client";
import React from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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
import { useUsername } from "@/hooks/useUsername";
import { errorMessage, getPlayerToken } from "@/lib/player";
import { LANGUAGE_NAMES } from "@/lib/words";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { Checkbox } from "@/components/ui/checkbox";

const formSchema = z.object({
  rounds: z.number(),
  timer: z.number(),
  language: z.enum(["nl", "en", "both"]),
  forDummies: z.boolean(),
});

export default function CreatePlaygroundForm() {
  const { username } = useUsername();
  const router = useRouter();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      rounds: 3,
      timer: 30,
      language: "nl",
      forDummies: false,
    },
  });

  const createPlayground = useMutation(api.playground.createPlayground);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!username || username === null) {
      toast.error("Username is required");
      router.push("/");
      return;
    }

    try {
      const result = await toast.promise(
        createPlayground({
          username,
          token: getPlayerToken(),
          language: values.language,
          rounds: values.rounds,
          timer: values.timer,
          forDummies: values.forDummies,
        }),
        {
          loading: "Creating playground..",
          success: "Playground created successfully",
          error: (error) => errorMessage(error, "Failed to create playground"),
        },
      );

      if (!result || !result.code) {
        console.error("No playground code returned");
        return;
      }

      // Add URL parameter if it's for dummies
      const url = values.forDummies
        ? `/playground/${result.code}?mode=dummy`
        : `/playground/${result.code}`;

      console.log("Navigation to:", url);

      // Force the router to navigate
      setTimeout(() => {
        router.push(url);
      }, 100);
    } catch (error) {
      console.error("Error creating playground:", error);
    }
  };
  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5 sm:space-y-7"
      >
        <FormField
          control={form.control}
          name="timer"
          render={({ field }) => (
            <Choice
              label="Time per round"
              value={String(field.value)}
              onChange={(value) => field.onChange(Number(value))}
              options={[30, 45, 60].map((seconds) => ({
                value: String(seconds),
                label: `${seconds} sec`,
              }))}
            />
          )}
        />
        <FormField
          control={form.control}
          name="rounds"
          render={({ field }) => (
            <Choice
              label="Rounds"
              value={String(field.value)}
              onChange={(value) => field.onChange(Number(value))}
              options={[3, 5, 7].map((rounds) => ({
                value: String(rounds),
                label: String(rounds),
              }))}
            />
          )}
        />
        <FormField
          control={form.control}
          name="language"
          render={({ field }) => (
            <Choice
              label="Language of the answers"
              value={field.value}
              onChange={field.onChange}
              options={(["nl", "en", "both"] as const).map((language) => ({
                value: language,
                label: LANGUAGE_NAMES[language],
              }))}
            />
          )}
        />

        <FormField
          control={form.control}
          name="forDummies"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center gap-4 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  className="border-muted-foreground/60 data-[state=checked]:bg-selected data-[state=checked]:border-selected size-7 cursor-pointer rounded-md border-2 [&_svg]:size-5"
                />
              </FormControl>
              <div>
                <FormLabel className="cursor-pointer text-lg font-semibold">
                  For Dummies mode
                </FormLabel>
                <p className="text-muted-foreground text-base">
                  Pick the country from a list instead of typing it
                </p>
              </div>
            </FormItem>
          )}
        />

        <button
          type="submit"
          className="cta w-full"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? "Creating..." : "Create game"}
        </button>
      </form>
    </Form>
  );
}

function Choice({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <FormItem className="gap-2.5">
      <span className="text-lg font-semibold">{label}</span>
      <ToggleGroup
        type="single"
        aria-label={label}
        value={value}
        // Clicking the selected option again keeps it selected
        onValueChange={(next) => next && onChange(next)}
        className="w-full gap-2"
      >
        {options.map((option) => (
          <ToggleGroupItem
            key={option.value}
            value={option.value}
            className="bg-card hover:bg-muted hover:text-foreground border-input data-[state=on]:bg-selected data-[state=on]:border-selected h-13 cursor-pointer rounded-xl border-[3px] text-base font-semibold first:rounded-xl last:rounded-xl data-[state=on]:text-white sm:h-15 sm:text-lg"
          >
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <FormMessage />
    </FormItem>
  );
}
