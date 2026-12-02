import React, { useState } from "react";
import DockNavbar from "./DockNavbar";
import SiteFooter from "./SiteFooter";
import SponsorSection from "./SponsorSection";
import AnnouncementBanner from "./AnnouncementBanner";
import { useIntroPhase } from "./IntroSplash";
import { apiClient } from "../lib/apiClient";
import type { AnnouncementRecord, EventRecord, SystemSettings } from "../shared/types";
import { getImageUrl, getServiceUrl } from "../utils/assets";
import "../styles/homepage.css";

interface HomepageProps {
  onNavigate: (page: string) => void;
  events: EventRecord[];
  settings: SystemSettings;
  announcements?: AnnouncementRecord[];
  onSelectEvent: (event: EventRecord) => void;
  onOpenGallery: () => void;
}

/* Crisp architectural section divider */
const SectionDivider: React.FC<{ bgClass?: string }> = ({ bgClass = "bg-[#F8FAFD]" }) => (
  <div className={`w-full ${bgClass}`}>
    <div className="max-w-7xl mx-auto px-6 lg:px-12">
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#8A9EBC]/45 to-transparent" />
    </div>
  </div>
);

const Homepage: React.FC<HomepageProps> = ({
  onNavigate,
  events,
  settings,
  announcements = [],
  onSelectEvent,
  onOpenGallery,
}) => {
  const introPhase = useIntroPhase();
  const isHeroRevealed = introPhase !== 'loading';
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactSubject, setContactSubject] = useState("");
  const [contactBody, setContactBody] = useState("");
  const [contactSent, setContactSent] = useState(false);
  const [contactErr, setContactErr] = useState<string | null>(null);

  const domainCards1 = [
    {
      img: getImageUrl("aws_infra.jpeg"),
      title: "AWS Infrastructure",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
        </svg>
      ),
      awsServices: [
        { name: "Amazon EC2", logo: getServiceUrl("ec2.png") },
        { name: "Amazon VPC", logo: getServiceUrl("vpc.png") },
      ]
    },
    {
      img: getImageUrl("cloud_computing.jpg.webp"),
      title: "Cloud Computing",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"></path>
        </svg>
      ),
      awsServices: [
        { name: "Amazon S3", logo: getServiceUrl("s3.png") },
        { name: "AWS Lambda", logo: getServiceUrl("lambda.png") },
      ]
    },
    {
      img: getImageUrl("devops.jpeg"),
      title: "DevOps",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
        </svg>
      ),
      awsServices: [
        { name: "AWS CodePipeline", logo: getServiceUrl("codepipeline.png") },
        { name: "Amazon EKS", logo: getServiceUrl("eks.png") },
      ]
    },
    {
      img: getImageUrl("software_arch.png.webp"),
      title: "Software Architecture",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
        </svg>
      ),
      awsServices: [
        { name: "AWS Amplify", logo: getServiceUrl("amplify.png") },
        { name: "AWS Organizations", logo: getServiceUrl("organisations.png") },
      ]
    }
  ];

  const domainCards2 = [
    {
      img: getImageUrl("aws_ml.png"),
      title: "Machine Learning",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
        </svg>
      ),
      awsServices: [
        { name: "Amazon SageMaker", logo: getServiceUrl("sagemaker.png") },
        { name: "Amazon Bedrock", logo: getServiceUrl("bedrock.png") },
      ]
    },
    {
      img: getImageUrl("frontend.png"),
      title: "Frontend & UI/UX",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"></path>
        </svg>
      ),
      awsServices: [
        { name: "AWS Amplify", logo: getServiceUrl("amplify.png") },
        { name: "Amazon CloudFront", logo: getServiceUrl("cloudfront.png") },
      ]
    },
    {
      img: getImageUrl("cloud-testing-tools.jpeg"),
      title: "Quality & Testing",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"></path>
        </svg>
      ),
      awsServices: [
        { name: "AWS CodePipeline", logo: getServiceUrl("codepipeline.png") },
        { name: "AWS CodeBuild", logo: getServiceUrl("codebuild.png") },
      ]
    },
    {
      img: getImageUrl("security.jpeg"),
      title: "Cybersecurity",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
        </svg>
      ),
      awsServices: [
        { name: "AWS IAM", logo: getServiceUrl("iam.png") },
        { name: "AWS Shield", logo: getServiceUrl("shield.png") },
      ]
    }
  ];

  const domainCards3 = [
    {
      img: getImageUrl("iot.jpg.webp"),
      title: "IoT & Hardware",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
        </svg>
      ),
      awsServices: [
        { name: "AWS IoT Core", logo: getServiceUrl("iotcore.png") },
        { name: "AWS Greengrass", logo: getServiceUrl("greengrass.png") },
      ]
    },
    {
      img: getImageUrl("opensource.jpg"),
      title: "Open Source",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"></path>
        </svg>
      ),
      awsServices: [
        { name: "AWS CodeCommit", logo: getServiceUrl("codesummit.png") },
        { name: "Amazon ECR", logo: getServiceUrl("ecr.png") },
      ]
    },
    {
      img: getImageUrl("product.jpeg"),
      title: "Product Management",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z"></path>
        </svg>
      ),
      awsServices: [
        { name: "AWS Organizations", logo: getServiceUrl("organisations.png") },
        { name: "AWS Cost Explorer", logo: getServiceUrl("costexpo.png") },
      ]
    },
    {
      img: getImageUrl("startup.png"),
      title: "Startups & Scaling",
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
        </svg>
      ),
      awsServices: [
        { name: "AWS Elastic Beanstalk", logo: getServiceUrl("beanstalk.png") },
        { name: "Amazon DynamoDB", logo: getServiceUrl("dynamodb.png") },
      ]
    }
  ];

  const whyJoinItems = [
    {
      icon: (
        <svg className="w-5 h-5 text-[#2B5797]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
        </svg>
      ),
      text: "Work on real-world cloud projects using AWS"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#2B5797]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
      ),
      text: "Prepare for AWS certifications with guided mentoring"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#2B5797]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
        </svg>
      ),
      text: "Collaborate in a passionate tech community"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#2B5797]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
        </svg>
      ),
      text: "Join internal hackathons and cloud sprints"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#2B5797]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
        </svg>
      ),
      text: "Attend technical workshops by AWS experts and alumni"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#2B5797]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"></path>
        </svg>
      ),
      text: "Get access to global AWS student programs"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#2B5797]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
        </svg>
      ),
      text: "Boost your resume with cloud experience and leadership"
    }
  ];

  const renderDomainCards = (cards: typeof domainCards1) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, i) => (
        <div
          key={i}
          className="relative rounded-xl overflow-hidden border border-[#D8E3F2] dark:border-[#243554] bg-white dark:bg-[#111B2E] hover:border-[#2B5797] dark:hover:border-[#60A5FA] shadow-sm hover:shadow-lg hover:shadow-[#2B5797]/10 transition duration-200 group card-glow"
        >
          <div className="h-0.5 w-full bg-transparent group-hover:bg-[#2B5797] dark:group-hover:bg-[#60A5FA] transition-colors duration-200" />
          {/* Domain header */}
          <div className="relative z-10 p-4 flex items-center gap-3">
            <div className="text-[#2B5797] dark:text-[#60A5FA] flex-none bg-[#D8E3F2]/60 dark:bg-[#1E293B] p-2.5 rounded-lg border border-[#D8E3F2] dark:border-[#334A6E] group-hover:bg-[#D8E3F2] dark:group-hover:bg-[#243554] transition-colors duration-200">{card.icon}</div>
            <h3 className="text-[#1B2C4E] dark:text-[#E6EEF9] font-bold text-xl tracking-tight group-hover:text-[#2B5797] dark:group-hover:text-[#60A5FA] transition-colors duration-150">{card.title}</h3>
          </div>
          {/* AWS Service chips */}
          <div className="relative z-10 px-4 pb-4 flex flex-wrap gap-2">
            {card.awsServices.map((svc, j) => (
              <div key={j} className="flex items-center gap-1.5 bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#243554] rounded-md px-2 py-1 hover:border-[#8A9EBC] transition-colors duration-150">
                <img src={svc.logo} alt={svc.name} className="w-4 h-4 object-contain flex-none" loading="lazy" />
                <span className="text-[11px] font-semibold text-[#1B2C4E] dark:text-[#CBD5E1] whitespace-nowrap">{svc.name}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <div
        className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] flex flex-col"
        style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
      >
        <DockNavbar onNavigate={onNavigate} currentPage="home" />

        <main className="flex-1 text-[#1B2C4E] dark:text-[#E6EEF9] min-w-0">

          {/* ══════════════════════════════════════════════════════════════
              HERO SECTION — Old Bhopal Heritage Meets Modern Cloud Tech
          ══════════════════════════════════════════════════════════════ */}
          <section
            id="home"
            className="relative w-full overflow-hidden pt-20 bg-[#F8FAFD] dark:bg-[#0B1220]"
          >
            {/* Static Optical Water Ripple Filter (no 60fps CPU noise re-evaluation) */}
            <svg
              width="1"
              height="1"
              className="absolute opacity-0 pointer-events-none overflow-hidden"
              aria-hidden="true"
            >
              <defs>
                <filter
                  id="lakeWaterRipples"
                  x="-10%"
                  y="-10%"
                  width="120%"
                  height="120%"
                  colorInterpolationFilters="sRGB"
                >
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.010 0.065"
                    numOctaves="2"
                    seed="5"
                    result="noise"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="noise"
                    scale="10"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
              </defs>
            </svg>

            {/* Full-Bleed Soft Glacial Corner Swooshes with Masked Mughal Jali Lattice */}
            <svg
              viewBox="0 0 1440 900"
              preserveAspectRatio="none"
              aria-hidden="true"
              className={`absolute inset-0 w-full h-full pointer-events-none z-10 transition-opacity duration-700 ${isHeroRevealed ? "opacity-100" : "opacity-0"
                }`}
            >
              <defs>
                {/* Delicate Nawabi / Mughal Geometric Jali Lattice */}
                <pattern
                  id="mughalJaliPattern"
                  width="36"
                  height="36"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M18 0 L23 13 L36 18 L23 23 L18 36 L13 23 L0 18 L13 13 Z"
                    fill="none"
                    stroke="#1B2C4E"
                    strokeWidth="0.85"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="4.5"
                    fill="none"
                    stroke="#1B2C4E"
                    strokeWidth="0.7"
                  />
                  <path
                    d="M0 0 L9 9 M36 0 L27 9 M0 36 L9 27 M36 36 L27 27"
                    fill="none"
                    stroke="#1B2C4E"
                    strokeWidth="0.65"
                  />
                </pattern>

                <clipPath id="cornerSwooshClip">
                  <path d="M0,0 L430,0 C292,54 148,154 0,320 Z" />
                </clipPath>
              </defs>

              {/* Top-left sweeping pale-blue corner swoosh */}
              <path
                d="M0,0 L430,0 C292,54 148,154 0,320 Z"
                className="fill-[#D8E3F2] dark:fill-[#16243D]"
                fillOpacity="0.68"
              />
              <path
                d="M0,0 L285,0 C192,38 96,110 0,225 Z"
                className="fill-[#8A9EBC] dark:fill-[#2B5797]"
                fillOpacity="0.2"
              />

              {/* Subtle Mughal Jali Lattice strictly masked inside top-left corner swoosh (5% opacity) */}
              <rect
                x="0"
                y="0"
                width="1440"
                height="900"
                fill="url(#mughalJaliPattern)"
                clipPath="url(#cornerSwooshClip)"
                opacity="0.05"
              />
            </svg>

            {/* Top-Right VIT Bhopal Emblem */}
            <div
              className={`absolute top-[5.25rem] sm:top-24 right-4 sm:right-10 lg:right-12 z-30 pointer-events-none select-none transition-all duration-700 delay-200 ${isHeroRevealed ? "opacity-90 translate-y-0" : "opacity-0 -translate-y-1"
                }`}
            >
              <img
                src={getImageUrl("vit-bhopal-logo.png")}
                alt="VIT Bhopal University"
                className="h-6 sm:h-9 lg:h-10 w-auto object-contain dark:bg-white/90 dark:px-2 dark:py-0.5 dark:rounded-md"
              />
            </div>

            {/* Delicate Upper-Right Minimalist Bird Silhouettes (in-place wing-flap & hover) */}
            <svg
              viewBox="0 0 180 76"
              aria-hidden="true"
              className={`absolute top-36 sm:top-40 right-4 sm:right-16 lg:right-24 w-20 sm:w-32 h-auto text-[#1B2C4E] dark:text-[#93C5FD] pointer-events-none select-none z-20 transition-all duration-[1000ms] delay-300 ${isHeroRevealed ? "opacity-30 translate-x-0" : "opacity-0 translate-x-3"
                }`}
            >
              <g className="bird-hover-1">
                <path
                  d="M14 42 C21 35, 29 36, 33 41 C37 36, 45 35, 52 42"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="d"
                    dur="2.8s"
                    repeatCount="indefinite"
                    calcMode="spline"
                    keyTimes="0; 0.3; 0.6; 0.85; 1"
                    keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1"
                    values="
                      M14 42 C21 35, 29 36, 33 41 C37 36, 45 35, 52 42;
                      M16 32 C22 33, 29 37, 33 42 C37 37, 44 33, 50 32;
                      M14 46 C22 39, 29 37, 33 40 C37 37, 44 39, 52 46;
                      M14 42 C21 35, 29 36, 33 41 C37 36, 45 35, 52 42;
                      M14 42 C21 35, 29 36, 33 41 C37 36, 45 35, 52 42
                    "
                  />
                </path>
              </g>
              <g className="bird-hover-2">
                <path
                  d="M58 26 C63 21, 69 21, 72 25 C75 21, 81 21, 86 26"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.45"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="d"
                    dur="3.2s"
                    begin="-1.1s"
                    repeatCount="indefinite"
                    calcMode="spline"
                    keyTimes="0; 0.3; 0.6; 0.85; 1"
                    keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1"
                    values="
                      M58 26 C63 21, 69 21, 72 25 C75 21, 81 21, 86 26;
                      M60 19 C64 20, 69 22, 72 26 C75 22, 80 20, 84 19;
                      M58 29 C64 24, 69 22, 72 24 C75 22, 80 24, 86 29;
                      M58 26 C63 21, 69 21, 72 25 C75 21, 81 21, 86 26;
                      M58 26 C63 21, 69 21, 72 25 C75 21, 81 21, 86 26
                    "
                  />
                </path>
              </g>
              <g className="bird-hover-3">
                <path
                  d="M92 48 C96 44, 101 44, 104 47 C107 44, 112 44, 116 48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="d"
                    dur="2.6s"
                    begin="-0.6s"
                    repeatCount="indefinite"
                    calcMode="spline"
                    keyTimes="0; 0.3; 0.6; 0.85; 1"
                    keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1"
                    values="
                      M92 48 C96 44, 101 44, 104 47 C107 44, 112 44, 116 48;
                      M93 42 C97 43, 101 45, 104 48 C107 45, 111 43, 115 42;
                      M92 50 C97 46, 101 45, 104 46 C107 45, 111 46, 116 50;
                      M92 48 C96 44, 101 44, 104 47 C107 44, 112 44, 116 48;
                      M92 48 C96 44, 101 44, 104 47 C107 44, 112 44, 116 48
                    "
                  />
                </path>
              </g>
              <g className="bird-hover-4">
                <path
                  d="M118 20 C123 15, 129 16, 132 19 C135 16, 141 15, 146 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="d"
                    dur="3.4s"
                    begin="-2s"
                    repeatCount="indefinite"
                    calcMode="spline"
                    keyTimes="0; 0.3; 0.6; 0.85; 1"
                    keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1"
                    values="
                      M118 20 C123 15, 129 16, 132 19 C135 16, 141 15, 146 20;
                      M120 13 C124 14, 129 17, 132 20 C135 17, 140 14, 144 13;
                      M118 23 C124 18, 129 17, 132 18 C135 17, 140 18, 146 23;
                      M118 20 C123 15, 129 16, 132 19 C135 16, 141 15, 146 20;
                      M118 20 C123 15, 129 16, 132 19 C135 16, 141 15, 146 20
                    "
                  />
                </path>
              </g>
              <g className="bird-hover-5">
                <path
                  d="M148 34 C151 31, 155 31, 157 34 C159 31, 163 31, 166 34"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="d"
                    dur="2.5s"
                    begin="-1.7s"
                    repeatCount="indefinite"
                    calcMode="spline"
                    keyTimes="0; 0.3; 0.6; 0.85; 1"
                    keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1"
                    values="
                      M148 34 C151 31, 155 31, 157 34 C159 31, 163 31, 166 34;
                      M149 29 C152 30, 155 32, 157 35 C159 32, 162 30, 165 29;
                      M148 36 C152 33, 155 32, 157 33 C159 32, 162 33, 166 36;
                      M148 34 C151 31, 155 31, 157 34 C159 31, 163 31, 166 34;
                      M148 34 C151 31, 155 31, 157 34 C159 31, 163 31, 166 34
                    "
                  />
                </path>
              </g>
            </svg>

            {/* Delicate Upper-Left Minimalist Bird Silhouettes (in-place wing-flap & hover) */}
            <svg
              viewBox="0 0 180 76"
              aria-hidden="true"
              className={`absolute top-44 sm:top-48 left-4 sm:left-16 lg:left-24 w-16 sm:w-28 h-auto text-[#1B2C4E] dark:text-[#93C5FD] pointer-events-none select-none z-20 transition-all duration-[1000ms] delay-300 ${isHeroRevealed ? "opacity-30 translate-x-0" : "opacity-0 -translate-x-3"
                }`}
            >
              <g className="bird-hover-2">
                <path
                  d="M16 34 C21 29, 27 29, 30 33 C33 29, 39 29, 44 34"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="d"
                    dur="3.1s"
                    begin="-0.4s"
                    repeatCount="indefinite"
                    calcMode="spline"
                    keyTimes="0; 0.3; 0.6; 0.85; 1"
                    keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1"
                    values="
                      M16 34 C21 29, 27 29, 30 33 C33 29, 39 29, 44 34;
                      M18 27 C22 28, 27 30, 30 34 C33 30, 38 28, 42 27;
                      M16 37 C22 32, 27 30, 30 32 C33 30, 38 32, 44 37;
                      M16 34 C21 29, 27 29, 30 33 C33 29, 39 29, 44 34;
                      M16 34 C21 29, 27 29, 30 33 C33 29, 39 29, 44 34
                    "
                  />
                </path>
              </g>
              <g className="bird-hover-4">
                <path
                  d="M46 20 C50 16, 55 16, 58 19 C61 16, 66 16, 70 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="d"
                    dur="2.7s"
                    begin="-1.3s"
                    repeatCount="indefinite"
                    calcMode="spline"
                    keyTimes="0; 0.3; 0.6; 0.85; 1"
                    keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1"
                    values="
                      M46 20 C50 16, 55 16, 58 19 C61 16, 66 16, 70 20;
                      M47 14 C51 15, 55 17, 58 20 C61 17, 65 15, 69 14;
                      M46 22 C51 18, 55 17, 58 18 C61 17, 65 18, 70 22;
                      M46 20 C50 16, 55 16, 58 19 C61 16, 66 16, 70 20;
                      M46 20 C50 16, 55 16, 58 19 C61 16, 66 16, 70 20
                    "
                  />
                </path>
              </g>
              <g className="bird-hover-1">
                <path
                  d="M72 44 C78 38, 86 38, 90 43 C94 38, 102 38, 108 44"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.55"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="d"
                    dur="2.9s"
                    begin="-1.9s"
                    repeatCount="indefinite"
                    calcMode="spline"
                    keyTimes="0; 0.3; 0.6; 0.85; 1"
                    keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1"
                    values="
                      M72 44 C78 38, 86 38, 90 43 C94 38, 102 38, 108 44;
                      M74 35 C80 36, 86 39, 90 44 C94 39, 100 36, 106 35;
                      M72 48 C80 41, 86 39, 90 42 C94 39, 100 41, 108 48;
                      M72 44 C78 38, 86 38, 90 43 C94 38, 102 38, 108 44;
                      M72 44 C78 38, 86 38, 90 43 C94 38, 102 38, 108 44
                    "
                  />
                </path>
              </g>
              <g className="bird-hover-3">
                <path
                  d="M114 28 C118 24, 123 24, 126 27 C129 24, 134 24, 138 28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="d"
                    dur="2.4s"
                    begin="-0.8s"
                    repeatCount="indefinite"
                    calcMode="spline"
                    keyTimes="0; 0.3; 0.6; 0.85; 1"
                    keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1"
                    values="
                      M114 28 C118 24, 123 24, 126 27 C129 24, 134 24, 138 28;
                      M115 22 C119 23, 123 25, 126 28 C129 25, 133 23, 137 22;
                      M114 30 C119 26, 123 25, 126 26 C129 25, 133 26, 138 30;
                      M114 28 C118 24, 123 24, 126 27 C129 24, 134 24, 138 28;
                      M114 28 C118 24, 123 24, 126 27 C129 24, 134 24, 138 28
                    "
                  />
                </path>
              </g>
            </svg>

            {/* Full-Bleed Bhopal Skyline & Extended Natural Rippling Lake */}
            <div className="absolute inset-x-0 bottom-[3.75rem] sm:bottom-[5.25rem] lg:bottom-[6.5rem] w-full aspect-[978/562] pointer-events-none z-20 select-none">
              {/* 1. Seamless True-Axis Extended Water Reflection BEHIND crisp skyline & boat (anchored right at shoreline y=90.6%) */}
              <div
                className={`absolute inset-x-0 top-[90.6%] bottom-[-3.75rem] sm:bottom-[-5.25rem] lg:bottom-[-6.5rem] z-0 overflow-hidden transition-opacity duration-1000 delay-200 ${isHeroRevealed ? "opacity-100" : "opacity-0"
                  }`}
              >
                {/* Soft base lake tint right at shoreline so semi-transparent PNG water edge never exposes bright gap */}
                <div
                  className="absolute inset-x-0 top-0 h-10 pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(to bottom, rgba(43,87,151,0.16) 0%, rgba(138,158,188,0.08) 55%, transparent 100%)",
                  }}
                />

                {/* Offset mirror so dark treeline & mosque base (orig y=89.0%) meet waterline y=90.8% seamlessly with zero pale gap */}
                <div
                  className="lake-ripple-surface relative w-full aspect-[978/562]"
                  style={{
                    transform: "translateY(-10.8%)",
                    WebkitMaskImage:
                      "linear-gradient(to bottom, black 0%, black 46%, transparent 98%)",
                    maskImage:
                      "linear-gradient(to bottom, black 0%, black 46%, transparent 98%)",
                  }}
                >
                  <img
                    src={getImageUrl("hero/hero-lake-hills.png")}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover object-bottom scale-y-[-1] blur-[0.7px] opacity-85"
                  />
                  <img
                    src={getImageUrl("hero/hero-taj-ul-masajid.png")}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover object-bottom scale-y-[-1] blur-[0.7px] opacity-80"
                  />
                </div>

                {/* Natural soft sunlit shimmer warped lightly through lake optics (strictly on lower water) */}
                <div
                  className="lake-ripple-surface lake-sheen-drift absolute inset-x-[-6%] top-[38%] h-12 mix-blend-soft-light pointer-events-none"
                  style={{
                    background:
                      "radial-gradient(ellipse 65% 45% at 50% 50%, rgba(248,250,253,0.6) 0%, rgba(216,227,242,0.25) 45%, transparent 100%)",
                  }}
                  aria-hidden="true"
                />

                {/* Smooth natural lake fade into page background strictly below boat */}
                <div
                  className="absolute inset-x-0 top-[42%] bottom-0 dark:hidden"
                  style={{
                    background:
                      "linear-gradient(to bottom, rgba(216,227,242,0) 0%, rgba(216,227,242,0.42) 48%, #F8FAFD 98%)",
                  }}
                />
                <div
                  className="hidden dark:block absolute inset-x-0 top-[42%] bottom-0"
                  style={{
                    background:
                      "linear-gradient(to bottom, rgba(11,18,32,0) 0%, rgba(11,18,32,0.58) 48%, #0B1220 98%)",
                  }}
                />
              </div>

              {/* 2. Rippled Upper-Lake Water Surface (100% open water below y=90.8% ripples freely with zero static overlay muting it) */}
              <div
                className={`absolute inset-0 z-[6] pointer-events-none transition-opacity duration-1000 delay-200 ${isHeroRevealed ? "opacity-100" : "opacity-0"
                  }`}
                style={{
                  clipPath: "inset(90.8% 0 0 0)",
                }}
              >
                <div className="lake-ripple-surface absolute inset-0">
                  <div
                    className="absolute inset-0"
                    style={{
                      WebkitMaskImage:
                        "linear-gradient(to bottom, transparent 89.2%, black 90.2%, black 96%, transparent 100%)",
                      maskImage:
                        "linear-gradient(to bottom, transparent 89.2%, black 90.2%, black 96%, transparent 100%)",
                    }}
                  >
                    <img
                      src={getImageUrl("hero/hero-lake-hills.png")}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover object-bottom"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Crisp Static Skyline Above Waterline (<=90.9%) + Razor-Sharp Boat Island */}
              <div
                className="absolute inset-0 z-10"
                style={{
                  WebkitMaskImage:
                    "linear-gradient(to bottom, black 0%, black 90.8%, transparent 91.5%)",
                  maskImage:
                    "linear-gradient(to bottom, black 0%, black 90.8%, transparent 91.5%)",
                }}
              >
                <img
                  src={getImageUrl("hero/hero-lake-hills.png")}
                  alt="Bhopal Upper Lake and Hills"
                  className={`absolute inset-0 w-full h-full object-cover object-bottom transition-all duration-[950ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${isHeroRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
                    }`}
                />
                <img
                  src={getImageUrl("hero/hero-taj-ul-masajid.png")}
                  alt="Taj-ul-Masajid Bhopal"
                  className={`absolute inset-0 w-full h-full object-cover object-bottom transition-all duration-[950ms] delay-100 ease-[cubic-bezier(0.16,1,0.3,1)] ${isHeroRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                    }`}
                />
              </div>

              {/* Crisp Static Boat Island (stays sharp while surrounding lake water ripples) */}
              <div
                className={`absolute inset-0 z-10 pointer-events-none transition-opacity duration-[950ms] ${isHeroRevealed ? "opacity-100" : "opacity-0"
                  }`}
                style={{
                  clipPath: "inset(90.9% 0 0 0)",
                  WebkitMaskImage:
                    "radial-gradient(ellipse 5.4% 3.2% at 33.2% 93.7%, black 52%, transparent 100%)",
                  maskImage:
                    "radial-gradient(ellipse 5.4% 3.2% at 33.2% 93.7%, black 52%, transparent 100%)",
                }}
              >
                <img
                  src={getImageUrl("hero/hero-lake-hills.png")}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-bottom"
                />
              </div>

              {/*
                Ready-to-enable split skyline & floating boat layer (z-20, above water & gradients):
                1. Place /skyline-no-boat.png and /boat.png in /public
                2. Swap hero-lake-hills.png above with /skyline-no-boat.png
                3. Uncomment the animated boat block below:
                <div className="absolute left-[27.5%] bottom-[4.5%] w-[8.5%] z-20 pointer-events-none">
                  <div className="boat-drift-x">
                    <div className="boat-bob-y relative">
                      <img
                        src="/boat.png"
                        alt="Boat on Upper Lake Bhopal"
                        className="boat-rock w-full h-auto object-contain"
                      />
                      <div className="mx-auto -mt-1 w-[82%] h-2 rounded-full bg-[#1B2C4E]/30 blur-[2px]" />
                    </div>
                  </div>
                </div>
              */}

              {/* Soft Top Sky Feather */}
              <div className="absolute inset-x-0 top-0 z-10 h-14 bg-gradient-to-b from-[#F8FAFD] dark:from-[#0B1220] to-transparent" />
            </div>

            {/* Airy Centerpiece Typography Composition (preserves exact vertical position) */}
            <div
              className={`relative z-30 min-h-[calc(100dvh-5rem)] flex flex-col items-center justify-center text-center px-4 sm:px-6 pt-8 sm:pt-12 pb-36 sm:pb-52 lg:pb-60 transition-all duration-[750ms] delay-100 ease-[cubic-bezier(0.16,1,0.3,1)] ${isHeroRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
                }`}
            >
              {/* Heritage Coordinates Kicker */}
              <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.22em] text-[#8A9EBC] dark:text-[#94A3B8] mb-3 sm:mb-4">
                23.2599° N, 77.4126° E • BHOPAL
              </p>

              {/* Crisp AWS Smile Mark */}
              <svg
                viewBox="0 0 120 52"
                className="w-14 sm:w-[4.5rem] h-auto mb-3 sm:mb-4 text-[#1B2C4E] dark:text-[#E6EEF9]"
                aria-hidden="true"
              >
                <text
                  x="60"
                  y="28"
                  textAnchor="middle"
                  fill="currentColor"
                  fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  fontWeight="800"
                  fontSize="30"
                  letterSpacing="-1"
                >
                  aws
                </text>
                <path
                  d="M26 36 C46 47, 74 47, 94 37"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M88 34 L96 36.5 L92.5 43.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {/* Editorial Serif Display Title */}
              <h1
                className="font-semibold tracking-[-0.02em] text-[#2B5797] dark:text-[#60A5FA] leading-[1.05] uppercase"
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: "clamp(2.25rem, 1.5rem + 4vw, 5rem)",
                }}
              >
                AWS Student <br />
                <span>Builder Groups</span>
              </h1>

              {/* Ornamental Diamond-Capped Dividers Flanking Bhopal Wordmark */}
              <div className="mt-5 sm:mt-6 w-full max-w-xl flex items-center justify-center gap-3 sm:gap-6 px-2">
                <div className="flex-1 text-center">
                  <p className="text-[10.5px] sm:text-xs font-semibold text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wide">
                    VIT Bhopal
                  </p>
                  <div className="flex items-center my-2">
                    <span className="h-[1px] flex-1 bg-[#1B2C4E] dark:bg-[#93C5FD]/60" />
                    <span className="w-1.5 h-1.5 rotate-45 bg-[#1B2C4E] dark:bg-[#93C5FD] flex-none" />
                  </div>
                  <p className="text-[10.5px] sm:text-xs font-medium text-[#2B5797] dark:text-[#60A5FA] tracking-wide">
                    AWS Cloud Club
                  </p>
                </div>

                <span
                  className="text-2xl sm:text-4xl md:text-[2.65rem] text-[#1B2C4E] dark:text-[#E6EEF9] leading-none px-1 select-none"
                  style={{ fontFamily: "'Rozha One', Georgia, serif" }}
                  aria-label="Bhopal"
                >
                  भोपाल
                </span>

                <div className="flex-1 text-center">
                  <p className="text-[10.5px] sm:text-xs font-semibold text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wide">
                    Build • Learn
                  </p>
                  <div className="flex items-center my-2">
                    <span className="w-1.5 h-1.5 rotate-45 bg-[#1B2C4E] dark:bg-[#93C5FD] flex-none" />
                    <span className="h-[1px] flex-1 bg-[#1B2C4E] dark:bg-[#93C5FD]/60" />
                  </div>
                  <p className="text-[10.5px] sm:text-xs font-medium text-[#2B5797] dark:text-[#60A5FA] tracking-wide">
                    Innovate Together
                  </p>
                </div>
              </div>

              {/* Refined Actions */}
              <div className="mt-7 sm:mt-9 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 w-full max-w-lg sm:max-w-none">
                <button
                  type="button"
                  onClick={() => onNavigate("events")}
                  className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 rounded-lg bg-[#1B2C4E] dark:bg-[#2B5797] hover:bg-[#2B5797] dark:hover:bg-[#3B82F6] border border-[#1B2C4E] dark:border-[#2B5797] text-[#F8FAFD] text-xs font-semibold uppercase tracking-[0.08em] shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
                >
                  <span>Explore Events</span>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("topics")}
                  className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 rounded-lg bg-[#D8E3F2]/80 dark:bg-[#162238] hover:bg-[#D8E3F2] dark:hover:bg-[#1E293B] border border-[#8A9EBC]/60 dark:border-[#334A6E] text-[#1B2C4E] dark:text-[#E6EEF9] text-xs font-semibold uppercase tracking-[0.08em] hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200"
                >
                  <span>Explore Domains</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(settings.isHiringOpen ? "recruitment" : "about")}
                  className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 rounded-lg bg-[#F8FAFD] dark:bg-[#0F172A] hover:bg-[#D8E3F2]/45 dark:hover:bg-[#1E293B] border border-[#8A9EBC]/55 dark:border-[#334A6E] hover:border-[#2B5797] text-[#2B5797] dark:text-[#60A5FA] text-xs font-semibold uppercase tracking-[0.08em] hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200"
                >
                  <span>{settings.isHiringOpen ? "Join Core Team" : "Meet the Builders"}</span>
                </button>
              </div>
            </div>

            {/* Extra bottom space dedicated to expanded lake water & reflection */}
            <div className="h-[3.75rem] sm:h-[5.25rem] lg:h-[6.5rem] w-full pointer-events-none" aria-hidden="true" />
          </section>

          <AnnouncementBanner
            settings={settings}
            announcements={announcements}
            onAction={onNavigate}
          />

          {/* ══════════════════════════════════════════════════════════════
              ABOUT CLUB SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section id="about" className="py-14 sm:py-16 px-4 sm:px-6 lg:px-12 bg-[#D8E3F2] dark:bg-[#121C2E] relative noise-bg">
            <div className="max-w-7xl mx-auto relative z-10">
              <h2 className="text-3xl sm:text-4xl text-[#1B2C4E] dark:text-[#E6EEF9] mb-8 sm:mb-10 uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>About Our Club</h2>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
                <div className="lg:col-span-2 space-y-5">
                  <p className="text-sm sm:text-base text-[#232F3E]/90 dark:text-[#CBD5E1] leading-relaxed">
                    The AWS Cloud Club is a vibrant community dedicated to exploring, learning, and mastering Amazon Web Services. Whether you're a beginner curious about cloud computing or an experienced developer looking to deepen your expertise, our club provides a supportive environment for growth.
                  </p>
                  <p className="text-sm sm:text-base text-[#232F3E]/90 dark:text-[#CBD5E1] leading-relaxed">
                    We organize workshops, hackathons, guest lectures, and collaborative projects to help members gain hands-on experience and prepare for industry certifications. Our goal is to foster innovation and build a strong network of cloud professionals.
                  </p>
                </div>
                <div className="lg:col-span-1 space-y-5">
                  <div className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] rounded-xl p-6 shadow-sm hover:border-[#2B5797] dark:hover:border-[#60A5FA] transition-colors">
                    <div className="text-[#2B5797] dark:text-[#60A5FA] mb-4 bg-[#D8E3F2]/70 dark:bg-[#0F172A] w-fit p-3 rounded-xl border border-[#8A9EBC]/30 dark:border-[#334A6E]">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"></path>
                      </svg>
                    </div>
                    <h3 className="text-xl text-[#1B2C4E] dark:text-[#E6EEF9] mb-2 tracking-wide" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Cloud Innovation</h3>
                    <p className="text-sm text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">Building tomorrow's solutions with today's technology.</p>
                  </div>

                  {/* FAQs */}
                  <div className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] rounded-xl p-6 shadow-sm hover:border-[#2B5797] dark:hover:border-[#60A5FA] transition-colors">
                    <h4 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider mb-4 pb-2 border-b border-[#D8E3F2] dark:border-[#243554]">FAQs</h4>
                    <div className="space-y-4">
                      <div>
                        <h5 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-1">Who can join an AWS Student Builder Group?</h5>
                        <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">Open to any student enrolled in a post-secondary institution aged 18+ who is ready to build their tech future.</p>
                      </div>
                      <div>
                        <h5 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-1">Why should I join?</h5>
                        <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">To work on real-world projects, prepare for AWS certifications, and gain mentorship from cloud experts.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <SectionDivider bgClass="bg-[#D8E3F2] dark:bg-[#121C2E]" />

          {/* ══════════════════════════════════════════════════════════════
              EXPLORE DOMAINS SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section id="explore-cloud" className="py-14 sm:py-16 px-4 sm:px-6 lg:px-12 bg-[#F8FAFD] dark:bg-[#0B1220] relative grid-bg">
            <div className="max-w-7xl mx-auto relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center mb-10 sm:mb-12">
                <div className="lg:col-span-2 space-y-4">
                  <span className="section-tag">Our Domains</span>
                  <h2 className="text-3xl sm:text-4xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                    Explore the Domains We Focus On.
                  </h2>
                  <p className="text-sm sm:text-base text-[#232F3E]/85 dark:text-[#CBD5E1] leading-relaxed">
                    Dive into the key areas our <span className="text-[#2B5797] dark:text-[#60A5FA] font-semibold">AWS Club</span> specializes in —
                    from cloud infrastructure to cutting-edge AI and IoT solutions.
                  </p>
                </div>
                <div className="lg:col-span-1 flex justify-center lg:justify-end">
                  <div className="relative w-full max-w-sm aspect-video bg-[#D8E3F2] dark:bg-[#162238] border border-[#8A9EBC]/50 dark:border-[#243554] rounded-xl overflow-hidden shadow-md">
                    <video className="w-full h-full object-cover opacity-90" autoPlay muted loop playsInline preload="metadata">
                      <source src={getImageUrl("Video-182.mp4")} type="video/mp4" />
                    </video>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {renderDomainCards(domainCards1)}
                {renderDomainCards(domainCards2)}
                {renderDomainCards(domainCards3)}
              </div>
            </div>
          </section>

          <SectionDivider bgClass="bg-[#F8FAFD] dark:bg-[#0B1220]" />

          {/* ══════════════════════════════════════════════════════════════
              WHY JOIN SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section className="py-14 sm:py-16 px-4 sm:px-6 lg:px-12 bg-[#D8E3F2] dark:bg-[#121C2E] relative noise-bg">
            <div className="max-w-7xl mx-auto relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2 space-y-6">
                  <span className="section-tag">Why Join?</span>
                  <h2 className="text-3xl sm:text-4xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Why AWS Builder Group?</h2>
                  <p className="text-sm sm:text-base text-[#232F3E]/85 dark:text-[#CBD5E1] leading-relaxed">AWS Cloud Club is the best place to get a complete overview of recent insights and future trends in modern cloud development.</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {whyJoinItems.map((item, i) => (
                      <div key={i} className="flex items-start gap-3 bg-[#F8FAFD] dark:bg-[#162238] p-4 border border-[#8A9EBC]/45 dark:border-[#243554] rounded-xl shadow-sm hover:border-[#2B5797] dark:hover:border-[#60A5FA] hover:shadow transition-all duration-150">
                        <span className="flex-none bg-[#D8E3F2]/75 dark:bg-[#0F172A] p-2 rounded-lg border border-[#8A9EBC]/30 dark:border-[#334A6E] shadow-sm mt-0.5">{item.icon}</span>
                        <span className="text-sm text-[#1B2C4E] dark:text-[#E6EEF9] font-medium leading-snug">{item.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Event Photo Gallery */}
                <div className="lg:col-span-1">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={onOpenGallery}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onOpenGallery();
                      }
                    }}
                    title="Click to open interactive gallery"
                    className="relative h-80 sm:h-[37.5rem] overflow-hidden rounded-2xl border border-[#8A9EBC]/50 dark:border-[#243554] hover:border-[#2B5797] dark:hover:border-[#60A5FA] cursor-pointer bg-[#F8FAFD] dark:bg-[#0F172A] shadow-inner transition-colors"
                  >
                    <div className="scrolling-gallery flex flex-col gap-3 p-3">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
                        const ext = n === 6 ? "jpg" : "JPG";
                        return (
                          <div key={n} className="h-32 rounded-xl overflow-hidden relative flex-none border border-[#D8E3F2] dark:border-[#243554] shadow-sm">
                            <img src={getImageUrl(`${n}.${ext}`)} alt={`Gallery ${n}`} className="w-full h-full object-cover" loading="lazy" />
                            <div className="absolute inset-0 bg-[#1B2C4E]/10"></div>
                          </div>
                        );
                      })}
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
                        const ext = n === 6 ? "jpg" : "JPG";
                        return (
                          <div key={`dup-${n}`} className="h-32 rounded-xl overflow-hidden relative flex-none border border-[#D8E3F2] dark:border-[#243554] shadow-sm">
                            <img src={getImageUrl(`${n}.${ext}`)} alt={`Gallery ${n}`} className="w-full h-full object-cover" loading="lazy" />
                            <div className="absolute inset-0 bg-[#1B2C4E]/10"></div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <SectionDivider bgClass="bg-[#D8E3F2] dark:bg-[#121C2E]" />

          {/* ══════════════════════════════════════════════════════════════
              UPCOMING EVENTS SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section id="events" className="py-14 sm:py-16 px-4 sm:px-6 lg:px-12 bg-[#F8FAFD] dark:bg-[#0B1220] relative grid-bg">
            <div className="max-w-7xl mx-auto relative z-10">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
                <div>
                  <span className="section-tag mb-3 block">Schedule</span>
                  <h2 className="text-3xl sm:text-4xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Upcoming Events</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("recruitment")}
                  className="px-4 py-2 rounded-full bg-[#D8E3F2]/80 dark:bg-[#162238] border border-[#8A9EBC]/50 dark:border-[#334A6E] hover:border-[#2B5797] hover:bg-[#D8E3F2] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] hover:text-[#2B5797] transition"
                >
                  {settings.isHiringOpen ? "Core Team Hiring Open →" : "Explore Core Team →"}
                </button>
              </div>
              <div className={`grid gap-6 ${events.length === 1 ? "grid-cols-1 max-w-3xl mx-auto" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"}`}>
                {events.map((ev) => {
                  const seatsLeft = ev.maxCapacity === 0 ? "Unlimited" : Math.max(0, ev.maxCapacity - ev.currentRegistrations);
                  return (
                    <div
                      key={ev.id}
                      className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-6 sm:p-7 rounded-2xl flex flex-col justify-between hover:border-[#2B5797] dark:hover:border-[#60A5FA] shadow-sm hover:shadow-lg hover:shadow-[#2B5797]/10 transition duration-200 card-glow"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span className="inline-block bg-[#D8E3F2]/80 dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] text-xs font-bold px-2.5 py-0.5 rounded-full border border-[#8A9EBC]/40 dark:border-[#334A6E]">
                            {ev.category} • {ev.mode}
                          </span>
                          <span className="text-[11px] font-bold text-[#2B5797] dark:text-[#60A5FA]">
                            Free Pass &amp; Premium (₹{ev.registrationFee > 0 ? ev.registrationFee : 200})
                          </span>
                        </div>
                        <h3 className="text-2xl font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-1">{ev.title}</h3>
                        <p className="text-xs text-[#2B5797] dark:text-[#93C5FD] font-bold mb-4">
                          {new Date(ev.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} | {ev.timeDisplay} • {seatsLeft} seats left
                        </p>
                        <p className="text-sm text-[#232F3E]/85 dark:text-[#CBD5E1] leading-relaxed mb-4">{ev.description}</p>
                        {ev.highlights.length > 0 ? (
                          <div className="border-t border-[#D8E3F2] dark:border-[#243554] pt-4 mb-4 space-y-2">
                            {ev.highlights.map((h) => (
                              <p key={h} className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">• {h}</p>
                            ))}
                          </div>
                        ) : ev.speakersList.length > 0 ? (
                          <div className="border-t border-[#D8E3F2] dark:border-[#243554] pt-4 mb-4">
                            <h4 className="text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider mb-2">Featured Speakers</h4>
                            <ul className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 space-y-1 list-disc pl-4">
                              {ev.speakersList.map((s) => (
                                <li key={s}>{s}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectEvent(ev)}
                        className="w-full sm:w-fit px-5 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 mt-2 transition"
                      >
                        <span>Learn More &amp; Register</span>
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                      </button>
                    </div>
                  );
                })}
                {events.length === 0 && (
                  <div className="col-span-full bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-8 text-center text-sm text-[#8A9EBC]">
                    No upcoming events published right now. Check back soon!
                  </div>
                )}
              </div>
            </div>
          </section>

          <SectionDivider bgClass="bg-[#F8FAFD] dark:bg-[#0B1220]" />

          {/* ══════════════════════════════════════════════════════════════
              MEET THE BOARD SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section className="py-14 sm:py-16 px-4 sm:px-6 lg:px-12 bg-[#D8E3F2] dark:bg-[#121C2E] relative noise-bg">
            <div className="max-w-7xl mx-auto relative z-10">
              <span className="section-tag mb-3 block text-center mx-auto">Leadership</span>
              <h2 className="text-3xl sm:text-4xl text-[#1B2C4E] dark:text-[#E6EEF9] text-center mb-10 sm:mb-12 uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Meet the Board</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5 sm:gap-6">
                {[
                  { img: getImageUrl("akash.jpeg"), name: "Akash Kharabe", role: "President", desc: "AWS Cloud Club Captain" },
                  { img: getImageUrl("shreyansh.jpeg"), name: "Shreyansh Uttam", role: "Vice President", desc: "Fostering collaboration and supporting bold club goals." },
                  { img: getImageUrl("lakshya.jpeg"), name: "Lakshay Khtour", role: "General Secretary", desc: "Ensuring seamless execution behind the scenes for every initiative." },
                  { img: getImageUrl("navya.jpeg"), name: "Navya Srivastava", role: "Operational Lead", desc: "Orchestrating events and keeping the club running smoothly." },
                  { img: getImageUrl("yash.jpg"), name: "Yash Dhanraj Thakare", role: "Treasurer", desc: "Managing resources with integrity and fostering transparency." },
                ].map((member, i) => (
                  <div key={i} className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] p-6 rounded-xl text-center flex flex-col items-center hover:border-[#2B5797] dark:hover:border-[#60A5FA] shadow-sm hover:shadow-lg hover:shadow-[#2B5797]/10 transition duration-200">
                    <div className="w-24 h-24 mb-4 rounded-full overflow-hidden border-2 border-[#8A9EBC]/60 dark:border-[#334A6E] shadow-sm">
                      <img src={member.img} alt={member.name} className="object-cover w-full h-full" loading="lazy" />
                    </div>
                    <h3 className="text-base font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-0.5">{member.name}</h3>
                    <p className="text-xs font-bold text-[#2B5797] dark:text-[#60A5FA] mb-3">{member.role}</p>
                    <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">{member.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <SectionDivider bgClass="bg-[#D8E3F2] dark:bg-[#121C2E]" />

          {/* ══════════════════════════════════════════════════════════════
              SPONSOR REACH-OUT SECTION
          ══════════════════════════════════════════════════════════════ */}
          <SponsorSection events={events} />

          <SectionDivider bgClass="bg-[#F8FAFD] dark:bg-[#0B1220]" />

          {/* ══════════════════════════════════════════════════════════════
              CONTACT SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section id="contact" className="py-14 sm:py-16 px-4 sm:px-6 lg:px-12 bg-[#D8E3F2] dark:bg-[#121C2E] relative">
            <div className="max-w-4xl mx-auto text-center space-y-8 relative z-10">
              <div>
                <span className="section-tag mb-3 block mx-auto">Contact</span>
                <h2 className="text-3xl sm:text-4xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Get in Touch</h2>
                <p className="text-sm text-[#232F3E]/80 dark:text-[#CBD5E1]/80 mt-2">Have questions or want to learn more? Reach out to us!</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] p-6 rounded-xl shadow-sm hover:border-[#2B5797] dark:hover:border-[#60A5FA] transition duration-150">
                  <h3 className="text-base font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-2">Email Us</h3>
                  <a href={`mailto:${settings.contactEmail}`} className="text-sm text-[#2B5797] dark:text-[#60A5FA] font-bold hover:underline break-all">
                    {settings.contactEmail}
                  </a>
                </div>
                <div className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] p-6 rounded-xl shadow-sm hover:border-[#2B5797] dark:hover:border-[#60A5FA] transition duration-150">
                  <h3 className="text-base font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-3">Follow Us</h3>
                  <div className="flex justify-center space-x-4">
                    <a href="https://www.instagram.com/awscloudclub.vitb" aria-label="Instagram" className="text-[#8A9EBC] hover:text-[#2B5797] dark:hover:text-[#60A5FA] transition duration-150" target="_blank" rel="noreferrer">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5A4.25 4.25 0 0 0 20.5 16.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM17.25 5.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z" /></svg>
                    </a>
                    <a href="https://www.linkedin.com/company/aws-cloud-club-vitbhopaluniveristy/" aria-label="LinkedIn" className="text-[#8A9EBC] hover:text-[#2B5797] dark:hover:text-[#60A5FA] transition duration-150" target="_blank" rel="noreferrer">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                    </a>
                  </div>
                </div>
              </div>

              <div className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] rounded-xl p-5 sm:p-6 text-left shadow-sm">
                <h3 className="text-base font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-3">Send Us a Direct Message</h3>
                {contactSent ? (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-600/30 text-xs text-emerald-800 dark:text-emerald-300 flex flex-wrap justify-between items-center gap-2">
                    <span>Message received! Our team will get back to you soon.</span>
                    <button type="button" onClick={() => setContactSent(false)} className="underline font-semibold">Send another</button>
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setContactErr(null);
                      try {
                        await apiClient.submitContactMessage({
                          fullName: contactName,
                          email: contactEmail,
                          subject: contactSubject,
                          message: contactBody,
                        });
                        setContactSent(true);
                        setContactName("");
                        setContactEmail("");
                        setContactSubject("");
                        setContactBody("");
                      } catch (err: any) {
                        setContactErr(err?.message || "Failed to send message.");
                      }
                    }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    {contactErr && <p className="sm:col-span-2 text-xs text-red-600 dark:text-red-400">{contactErr}</p>}
                    <input
                      required
                      placeholder="Your Name *"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="px-3 py-2.5 rounded-lg bg-white dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Your Email *"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="px-3 py-2.5 rounded-lg bg-white dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                    />
                    <input
                      required
                      placeholder="Subject *"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-white dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                    />
                    <textarea
                      required
                      minLength={10}
                      rows={3}
                      placeholder="Your Message (10+ characters) *"
                      value={contactBody}
                      onChange={(e) => setContactBody(e.target.value)}
                      className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-white dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                    />
                    <div className="sm:col-span-2 flex justify-end">
                      <button
                        type="submit"
                        className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold transition"
                      >
                        Send Message
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </section>

          <SiteFooter onNavigate={onNavigate} />
        </main>
      </div>
    </>
  );
};

export default Homepage;
