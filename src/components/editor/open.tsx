"use client";

import dynamic from "next/dynamic";
import type { EditorProps } from "./editor";

/** The editor measures the window to lay itself out, so it only runs in the browser. */
const Editor = dynamic(() => import("./editor").then((file) => file.Editor), { ssr: false, loading: () => <div className="grid h-dvh place-items-center bg-desk font-sans text-sm text-slate">Opening the page</div> });

export const OpenEditor = (props: EditorProps) => <Editor key={props.path} {...props} />;
