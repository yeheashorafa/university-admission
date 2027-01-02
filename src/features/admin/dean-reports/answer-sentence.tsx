"use client";

import { Fragment, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { SentencePart, SentenceValue } from "./answer-sentences";
import { isolate, useCountText, useDecidedText, useRateText } from "./dean-figures";
import { Bone, SkeletonStatus } from "./skeletons";

export { useCountText };

/** Renders one part of an answer sentence from its key and values. */
export function useSentence() {
  const t = useTranslations("admin.deanReports");
  const countText = useCountText();
  const decidedText = useDecidedText();
  const rateText = useRateText();

  const render = (part: SentencePart): ReactNode => {
    const values: Record<string, ReactNode | number | string> = {};
    for (const [name, value] of Object.entries(part.values ?? {})) values[name] = resolve(value);
    return t.rich(part.key, { ...values, n: isolate } as Parameters<typeof t.rich>[1]);
  };

  const resolve = (value: SentenceValue): ReactNode | number | string => {
    if (typeof value === "number" || typeof value === "string") return value;
    if ("count" in value) return countText(value.count, value.value);
    if ("sample" in value) return decidedText(value.sample.numerator, value.sample.denominator);
    if ("percent" in value) return <bdi>{rateText(value.percent)}</bdi>;
    return render(value.part);
  };

  return render;
}

/**
 * The page's answer in one or two sentences, above every figure. While its sources load it is one skeleton line;
 * when one fails the page passes no parts and the failing section shows its own error.
 */
export function AnswerSentence({ parts, isPending = false }: { parts: SentencePart[] | null; isPending?: boolean }) {
  const render = useSentence();
  if (isPending) {
    return (
      <SkeletonStatus>
        <Bone className="h-7 w-full max-w-2xl" />
      </SkeletonStatus>
    );
  }
  if (!parts || parts.length === 0) return null;

  return (
    <p data-answer className="text-lg font-semibold leading-relaxed text-foreground">
      {parts.map((part, index) => (
        <Fragment key={part.key}>
          {index > 0 ? " " : null}
          {render(part)}
        </Fragment>
      ))}
    </p>
  );
}
