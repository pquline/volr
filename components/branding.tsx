"use client";

import { Link } from "@/i18n/client";
import Image from "next/image";
import * as React from "react";
import Logo from "../public/logo.png";

const Branding: React.FC = () => {
  return (
    <Link href="/" className="group flex items-center gap-3 rounded-md" aria-label="volr">
      <Image
        src={Logo}
        alt=""
        width={36}
        height={36}
        priority
        className="transition-transform duration-300 ease-out group-hover:-rotate-6 group-hover:scale-110"
      />
      <span className="hidden font-mono text-2xl font-extrabold tracking-tight min-[360px]:inline">volr</span>
    </Link>
  );
};

export default Branding;
