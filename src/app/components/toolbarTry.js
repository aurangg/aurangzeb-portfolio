"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Heatmap } from "@paper-design/shaders-react";
import Link from "next/link";
import {
  about_page,
  contact_page,
  home_page_url,
  photos_page,
  resume_page,
  work_page,
} from "@/constants/urls";
import { usePathname } from "next/navigation";
import {
  NavbarAbout,
  NavbarCV,
  NavbarHome,
  NavbarMail,
  NavbarPhotos,
  NavbarWork,
} from "@/constants/icons";
// import ThemeToggle from "./themeToggle";

const navLinks = [
  { href: home_page_url, label: "Home", icon: <NavbarHome /> },
  { href: work_page, label: "Work", icon: <NavbarWork /> },
  { href: about_page, label: "About", icon: <NavbarAbout /> },
  { href: photos_page, label: "Photos", icon: <NavbarPhotos /> },
  { href: resume_page, label: "Resume", icon: <NavbarCV /> },
];

export default function NavbarTest() {
  const pathname = usePathname();
  const [shrink, setShrink] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShrink(window.scrollY > 200);
    };

    const handleResize = () => {
      setIsSmallScreen(window.innerWidth < 640);
    };

    window.addEventListener("scroll", handleScroll);
    window.addEventListener("resize", handleResize);

    // Initial check for screen size
    handleResize();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <motion.nav
      className="navbar"
      animate={{
        transition: { duration: 0.3 },
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className={`navbar-container ${shrink && !hovered ? "shrink-gap" : ""}`}
      >
        <Link href="/" className="nav-logo">
          <Heatmap
            width={51}
            height={40}
            image="/portfolio-logo.svg"
            colors={["#0059ff", "#367bf2", "#ffe4cc"]}
            colorBack="#f5f8ff"
            contour={1}
            angle={116}
            noise={0}
            innerGlow={0.68}
            outerGlow={0}
            speed={1.02}
            scale={0.75}
          />
        </Link>

        {navLinks.map(({ href, label, icon }) => (
          <Link
            key={href}
            href={`/${href}`}
            className={`nav-items-link ${pathname === `/${href}` ? "opacity-1" : ""}`}
          >
            <div className="nav-one">
              <div
                className={`nav-dot ${pathname === `/${href}` ? "nav-active-dot" : ""}`}
              ></div>
              {icon}
            </div>
            <motion.span
              style={{ overflow: "hidden", whiteSpace: "nowrap" }}
              className={`nav-items-text ${pathname === `/${href}` ? "opacity-1" : ""}`}
              initial={{ width: "auto" }}
              animate={{
                // width: shrink && !hovered ? 0 : "auto",
                width: isSmallScreen ? "auto" : shrink && !hovered ? 0 : "auto",
              }}
              transition={{ duration: 0.2 }}
            >
              {label}
            </motion.span>
          </Link>
        ))}
        {/* <ThemeToggle /> */}
        <Link href={`/${contact_page}`} className={`project-btn navbar-btn`}>
          Get in touch
        </Link>
      </div>
    </motion.nav>
  );
}
