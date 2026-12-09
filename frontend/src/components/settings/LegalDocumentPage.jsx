"use client";

import { Page } from "@/components/layout/Page.jsx";
import { PageContent } from "@/components/layout/PageContent.jsx";
import { ResidentHeader } from "@/components/navigation/ResidentHeader.jsx";
import { useRouter } from "next/navigation";

// content: { title, lastUpdated, intro, sections }, see lib/termsContent.js
export const LegalDocumentPage = ({ headerTitle, content }) => {
  const router = useRouter();

  return (
    <Page className="bg-bg! overflow-hidden">
      <ResidentHeader
        title={headerTitle}
        handleClick={() => router.push("/profile/settings")}
        className="shadow-none bg-bg!"
      />

      <PageContent className="md:p-4! md:mt-20! md:mb-10">
        <div className="flex flex-col gap-8 pb-20">
          <div className="flex flex-col items-center text-center gap-1 pt-2">
            <h1 className="font-semibold text-lg text-text-primary">
              {content.title}
            </h1>
            <p className="text-xs text-gray-400">
              Last updated: {content.lastUpdated}
            </p>
          </div>

          <div className="bg-surface rounded-2xl new-border p-5 flex flex-col gap-8">
            <p className="text-sm text-gray-600 leading-relaxed">
              {content.intro}
            </p>

            {content.sections.map((section) => (
              <div className="flex flex-col gap-3" key={section.heading}>
                <h2 className="text-sm font-semibold text-text-primary">
                  {section.heading}
                </h2>
                {section.blocks.map((block, i) =>
                  block.type === "ul" ? (
                    <ul
                      className="list-disc marker:text-accent pl-5 flex flex-col gap-2 text-sm text-gray-600 leading-relaxed"
                      key={i}
                    >
                      {block.items.map((item, j) => (
                        <li key={j}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p
                      className="text-sm text-gray-600 leading-relaxed"
                      key={i}
                    >
                      {block.text}
                    </p>
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </PageContent>
    </Page>
  );
};
