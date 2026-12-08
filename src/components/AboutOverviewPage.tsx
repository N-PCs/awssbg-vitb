import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Users, Layers, X, ChevronLeft, ChevronRight } from "lucide-react";
import DockNavbar from "./DockNavbar";
import SiteFooter from "./SiteFooter";
import { SocialCard, InstagramIcon, LinkedInIcon, MeetupIcon } from "./ui/social-card";
import GlassFolder, { type FolderArt, type FolderFile, type FolderTechLogo } from "./ui/glass-folder-cards";
import { getServiceUrl } from "../utils/assets";
import communityDayTeamWebp from "../assets/images/community-day-team.webp";
import "../styles/about.css";

interface AboutOverviewPageProps {
  onNavigate: (page: string) => void;
}

interface CloudTechItem {
  name: string;
  meta: string;
  icon: string;
  description: string;
}

interface CloudDomainFolder {
  name: string;
  meta: string;
  hoverInfo: string;
  art: FolderArt;
  seed: number;
  tone: "light" | "dark";
  techLogos: FolderTechLogo[];
  files: FolderFile[];
  technologies: CloudTechItem[];
}

const CLOUD_DOMAINS: CloudDomainFolder[] = [
  {
    name: "Cloud Infrastructure",
    meta: "Compute · Storage · Networking",
    hoverInfo: "Architect scalable, resilient cloud foundations with virtualized compute, object storage, and isolated networks.",
    art: "aurora",
    seed: 3,
    tone: "light",
    techLogos: [
      { name: "Amazon EC2", src: getServiceUrl("ec2.png") },
      { name: "Amazon S3", src: getServiceUrl("s3.png") },
      { name: "Amazon VPC", src: getServiceUrl("vpc.png") },
      { name: "AWS Lambda", src: getServiceUrl("lambda.png") },
    ],
    files: [
      { name: "Amazon EC2", meta: "Compute", icon: getServiceUrl("ec2.png") },
      { name: "Amazon S3", meta: "Storage", icon: getServiceUrl("s3.png") },
      { name: "Amazon VPC", meta: "Networking", icon: getServiceUrl("vpc.png") },
      { name: "AWS Lambda", meta: "Serverless", icon: getServiceUrl("lambda.png") },
    ],
    technologies: [
      {
        name: "Amazon EC2",
        meta: "Elastic Compute",
        icon: getServiceUrl("ec2.png"),
        description: "Resizable virtual servers in the cloud with full control over OS, CPU, memory, and networking for any workload.",
      },
      {
        name: "Amazon S3",
        meta: "Object Storage",
        icon: getServiceUrl("s3.png"),
        description: "Industry-leading object storage built for 99.999999999% durability—ideal for static assets, backups, and data lakes.",
      },
      {
        name: "Amazon VPC",
        meta: "Virtual Networking",
        icon: getServiceUrl("vpc.png"),
        description: "Logically isolated private cloud network where you define subnets, route tables, and security gateways.",
      },
      {
        name: "AWS Lambda",
        meta: "Serverless Compute",
        icon: getServiceUrl("lambda.png"),
        description: "Run event-driven code without provisioning servers—pay only for the milliseconds your functions execute.",
      },
    ],
  },
  {
    name: "AI & Machine Learning",
    meta: "GenAI · Foundation Models · MLOps",
    hoverInfo: "Build Generative AI agents, RAG pipelines, and custom ML models using managed foundation model platforms.",
    art: "dusk",
    seed: 7,
    tone: "light",
    techLogos: [
      { name: "Amazon Bedrock", src: getServiceUrl("bedrock.png") },
      { name: "Amazon SageMaker", src: getServiceUrl("sagemaker.png") },
      { name: "AWS Lambda", src: getServiceUrl("lambda.png") },
    ],
    files: [
      { name: "Amazon Bedrock", meta: "GenAI", icon: getServiceUrl("bedrock.png") },
      { name: "Amazon SageMaker", meta: "MLOps", icon: getServiceUrl("sagemaker.png") },
      { name: "AWS Lambda", meta: "Inference", icon: getServiceUrl("lambda.png") },
    ],
    technologies: [
      {
        name: "Amazon Bedrock",
        meta: "Generative AI",
        icon: getServiceUrl("bedrock.png"),
        description: "Fully managed service offering unified API access to leading foundation models for chat, RAG, and AI agents.",
      },
      {
        name: "Amazon SageMaker",
        meta: "End-to-End MLOps",
        icon: getServiceUrl("sagemaker.png"),
        description: "Build, train, and deploy machine learning models at scale with managed notebooks, pipelines, and endpoints.",
      },
      {
        name: "AWS Lambda",
        meta: "Serverless Inference",
        icon: getServiceUrl("lambda.png"),
        description: "Orchestrate lightweight AI workflows, embeddings, and webhook triggers automatically on demand.",
      },
    ],
  },
  {
    name: "DevOps & Containers",
    meta: "CI/CD · Kubernetes · Automation",
    hoverInfo: "Automate build, test, and deployment pipelines with container orchestration and cloud-native registries.",
    art: "ember",
    seed: 11,
    tone: "light",
    techLogos: [
      { name: "Amazon EKS", src: getServiceUrl("eks.png") },
      { name: "Amazon ECR", src: getServiceUrl("ecr.png") },
      { name: "AWS CodePipeline", src: getServiceUrl("codepipeline.png") },
      { name: "AWS CodeBuild", src: getServiceUrl("codebuild.png") },
    ],
    files: [
      { name: "Amazon EKS", meta: "Kubernetes", icon: getServiceUrl("eks.png") },
      { name: "Amazon ECR", meta: "Registry", icon: getServiceUrl("ecr.png") },
      { name: "CodePipeline", meta: "CI/CD", icon: getServiceUrl("codepipeline.png") },
      { name: "CodeBuild", meta: "Build", icon: getServiceUrl("codebuild.png") },
    ],
    technologies: [
      {
        name: "Amazon EKS",
        meta: "Managed Kubernetes",
        icon: getServiceUrl("eks.png"),
        description: "Run production Kubernetes clusters on AWS without managing the control plane, with native VPC and IAM integration.",
      },
      {
        name: "Amazon ECR",
        meta: "Container Registry",
        icon: getServiceUrl("ecr.png"),
        description: "Secure, scalable Docker and OCI container image registry integrated directly with ECS, EKS, and Lambda.",
      },
      {
        name: "AWS CodePipeline",
        meta: "Continuous Delivery",
        icon: getServiceUrl("codepipeline.png"),
        description: "Automate release pipelines from source commit through build, test, and production deployment stages.",
      },
      {
        name: "AWS CodeBuild",
        meta: "Managed Build",
        icon: getServiceUrl("codebuild.png"),
        description: "Compile source code, run automated tests, and produce deployable packages with zero build servers to maintain.",
      },
    ],
  },
  {
    name: "Cloud Security",
    meta: "Identity · Governance · Protection",
    hoverInfo: "Enforce least-privilege access, DDoS mitigation, and multi-account governance across cloud workloads.",
    art: {
      style: "marble",
      colors: ["#091024", "#172E5C", "#2B5797", "#38BDF8", "#BAE6FD", "#F0F9FF"],
      scale: 0.68,
      warp: 3.1,
      angle: 0.4,
      gloss: 0.55,
      veins: 0.35,
    },
    seed: 15,
    tone: "light",
    techLogos: [
      { name: "AWS IAM", src: getServiceUrl("iam.png") },
      { name: "AWS Shield", src: getServiceUrl("shield.png") },
      { name: "AWS Organizations", src: getServiceUrl("organisations.png") },
    ],
    files: [
      { name: "AWS IAM", meta: "Identity", icon: getServiceUrl("iam.png") },
      { name: "AWS Shield", meta: "DDoS Defense", icon: getServiceUrl("shield.png") },
      { name: "Organizations", meta: "Governance", icon: getServiceUrl("organisations.png") },
    ],
    technologies: [
      {
        name: "AWS IAM",
        meta: "Identity & Access",
        icon: getServiceUrl("iam.png"),
        description: "Define fine-grained permissions, roles, and temporary credentials to enforce least-privilege security everywhere.",
      },
      {
        name: "AWS Shield",
        meta: "DDoS Protection",
        icon: getServiceUrl("shield.png"),
        description: "Always-on network and transport layer DDoS protection safeguarding applications running behind CloudFront and ALB.",
      },
      {
        name: "AWS Organizations",
        meta: "Multi-Account Governance",
        icon: getServiceUrl("organisations.png"),
        description: "Centrally manage multiple AWS accounts, consolidated billing, and organization-wide security guardrails.",
      },
    ],
  },
  {
    name: "Full-Stack & Edge",
    meta: "Web Apps · CDN · NoSQL",
    hoverInfo: "Ship fast modern web applications with global edge caching, full-stack hosting, and serverless NoSQL.",
    art: "glacier",
    seed: 19,
    tone: "light",
    techLogos: [
      { name: "AWS Amplify", src: getServiceUrl("amplify.png") },
      { name: "Amazon CloudFront", src: getServiceUrl("cloudfront.png") },
      { name: "Amazon DynamoDB", src: getServiceUrl("dynamodb.png") },
    ],
    files: [
      { name: "AWS Amplify", meta: "Full-Stack", icon: getServiceUrl("amplify.png") },
      { name: "CloudFront", meta: "Global CDN", icon: getServiceUrl("cloudfront.png") },
      { name: "DynamoDB", meta: "NoSQL", icon: getServiceUrl("dynamodb.png") },
    ],
    technologies: [
      {
        name: "AWS Amplify",
        meta: "Full-Stack Hosting",
        icon: getServiceUrl("amplify.png"),
        description: "Deploy modern React/Next.js web and mobile apps with Git-based CI/CD, auth, and backend APIs in minutes.",
      },
      {
        name: "Amazon CloudFront",
        meta: "Global Edge CDN",
        icon: getServiceUrl("cloudfront.png"),
        description: "Deliver static and dynamic content worldwide with low latency through 600+ edge locations.",
      },
      {
        name: "Amazon DynamoDB",
        meta: "Serverless NoSQL",
        icon: getServiceUrl("dynamodb.png"),
        description: "Single-digit millisecond NoSQL database that scales seamlessly from zero to millions of requests per second.",
      },
    ],
  },
  {
    name: "IoT & Architecture",
    meta: "Edge Devices · Serverless · Scale",
    hoverInfo: "Connect edge devices, process telemetry in real time, and design cost-optimized distributed architectures.",
    art: "verdant",
    seed: 23,
    tone: "light",
    techLogos: [
      { name: "AWS IoT Core", src: getServiceUrl("iotcore.png") },
      { name: "AWS Greengrass", src: getServiceUrl("greengrass.png") },
      { name: "Elastic Beanstalk", src: getServiceUrl("beanstalk.png") },
      { name: "Cost Explorer", src: getServiceUrl("costexpo.png") },
    ],
    files: [
      { name: "AWS IoT Core", meta: "MQTT / Edge", icon: getServiceUrl("iotcore.png") },
      { name: "Greengrass", meta: "Edge Runtime", icon: getServiceUrl("greengrass.png") },
      { name: "Beanstalk", meta: "PaaS", icon: getServiceUrl("beanstalk.png") },
      { name: "Cost Explorer", meta: "FinOps", icon: getServiceUrl("costexpo.png") },
    ],
    technologies: [
      {
        name: "AWS IoT Core",
        meta: "Connected Devices",
        icon: getServiceUrl("iotcore.png"),
        description: "Connect billions of IoT devices securely via MQTT/HTTPS and route telemetry directly to AWS analytics.",
      },
      {
        name: "AWS Greengrass",
        meta: "Edge Runtime",
        icon: getServiceUrl("greengrass.png"),
        description: "Run local compute, messaging, and ML inference right on edge hardware even when offline.",
      },
      {
        name: "Elastic Beanstalk",
        meta: "Managed PaaS",
        icon: getServiceUrl("beanstalk.png"),
        description: "Upload your app code and let AWS automatically handle capacity provisioning, load balancing, and health monitoring.",
      },
      {
        name: "AWS Cost Explorer",
        meta: "Cloud FinOps",
        icon: getServiceUrl("costexpo.png"),
        description: "Visualize, forecast, and optimize cloud spending patterns across services and student builder projects.",
      },
    ],
  },
];

const AboutOverviewPage: React.FC<AboutOverviewPageProps> = ({ onNavigate }) => {
  const [openingDomain, setOpeningDomain] = useState<CloudDomainFolder | null>(null);
  const [activeDomain, setActiveDomain] = useState<CloudDomainFolder | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const openTimerRef = useRef<number | null>(null);
  const swipeStartX = useRef<number | null>(null);

  const [folderWidth, setFolderWidth] = useState<number>(() => {
    if (typeof window === "undefined") return 310;
    if (window.innerWidth < 640) return Math.max(148, Math.min(188, Math.floor((window.innerWidth - 44) / 2)));
    if (window.innerWidth < 768) return 240;
    return 310;
  });

  useEffect(() => {
    const updateWidth = () => {
      if (window.innerWidth < 640) {
        setFolderWidth(Math.max(148, Math.min(188, Math.floor((window.innerWidth - 44) / 2))));
      } else if (window.innerWidth < 768) {
        setFolderWidth(240);
      } else {
        setFolderWidth(310);
      }
    };
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!activeDomain) {
      setModalVisible(false);
      return;
    }
    const raf = requestAnimationFrame(() => setModalVisible(true));
    const total = activeDomain.technologies.length;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFlashcards();
      else if (e.key === "ArrowRight") setCardIndex((i) => (i + 1) % total);
      else if (e.key === "ArrowLeft") setCardIndex((i) => (i - 1 + total) % total);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeDomain]);

  const closeFlashcards = () => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    setModalVisible(false);
    setActiveDomain(null);
    setOpeningDomain(null);
  };

  const openDomainFlashcards = (domain: CloudDomainFolder, initialIdx = 0) => {
    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    setOpeningDomain(domain);
    setCardIndex(initialIdx);
    openTimerRef.current = window.setTimeout(() => {
      setActiveDomain(domain);
      openTimerRef.current = null;
    }, 420);
  };

  const currentTech = activeDomain?.technologies[cardIndex];

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] flex flex-col"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      <DockNavbar onNavigate={onNavigate} currentPage="overview" />

      <main className="flex-1 min-w-0 pt-20">
        {/* About Overview Section */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 border-b border-[#D8E3F2]/70 dark:border-[#1E293B]">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
              <span className="section-tag mb-4 block mx-auto">About Us</span>
              <h1
                className="text-4xl sm:text-5xl md:text-6xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider mb-4"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                AWS Student <span className="text-[#2B5797] dark:text-[#60A5FA]">Builder Group</span>
              </h1>
              <p className="text-sm sm:text-base text-[#232F3E]/85 dark:text-[#CBD5E1] leading-relaxed">
                AWS Student Builder Group at VIT Bhopal is a student-led cloud community empowering builders to learn,
                architect, and ship real-world projects on AWS. From interactive cloud labs and certification study jams
                to flagship summits like AWS Student Community Day, we bring curious minds together to grow by building.
              </p>
            </div>

            {/* Group Image */}
            <div className="mb-10 sm:mb-12 max-w-4xl mx-auto overflow-hidden rounded-2xl border border-[#D8E3F2] dark:border-[#243554] bg-white dark:bg-[#111B2E] shadow-md">
              <div className="relative w-full overflow-hidden">
                <img
                  src={communityDayTeamWebp}
                  alt="AWS Student Builder Group VIT Bhopal community members"
                  className="h-auto w-full object-contain"
                  loading="eager"
                  decoding="async"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F1A2E]/80 via-[#0F1A2E]/30 to-transparent px-5 py-4">
                  <p className="text-xs sm:text-sm font-semibold text-white">
                    AWS Student Builder Group — VIT Bhopal University
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-xl p-6 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-[#D8E3F2]/70 dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] flex items-center justify-center mb-4">
                  <Layers className="w-5 h-5" />
                </div>
                <h2 className="text-xl text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wide mb-1.5" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  Hands-On Cloud Labs
                </h2>
                <p className="text-xs sm:text-sm text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">
                  Practical workshops covering serverless, containers, cloud security, and Generative AI on AWS instead of slide-only theory.
                </p>
              </div>

              <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-xl p-6 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-[#D8E3F2]/70 dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] flex items-center justify-center mb-4">
                  <Users className="w-5 h-5" />
                </div>
                <h2 className="text-xl text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wide mb-1.5" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  Peer Mentorship
                </h2>
                <p className="text-xs sm:text-sm text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">
                  Collaborative project cohorts, AWS certification prep circles, and direct guidance from senior student builders and leads.
                </p>
              </div>

              <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-xl p-6 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-[#D8E3F2]/70 dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] flex items-center justify-center mb-4">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h2 className="text-xl text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wide mb-1.5" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  Community Flagships
                </h2>
                <p className="text-xs sm:text-sm text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">
                  Campus-wide technical conferences, hackathons, and speaker sessions connecting VIT Bhopal builders with industry practitioners.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Domains Section */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 bg-[#D8E3F2]/35 dark:bg-[#0F172A]/60">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
              <span className="section-tag mb-4 block mx-auto">Cloud Domains</span>
              <h2
                className="text-4xl md:text-5xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider mb-3"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                Cloud <span className="text-[#2B5797] dark:text-[#60A5FA]">Technologies</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#232F3E]/80 dark:text-[#CBD5E1]/80">
                Tap any folder to open interactive technology flashcards and slide through the AWS services inside.
              </p>
            </div>

            <div className="grid grid-cols-2 xl:grid-cols-3 justify-items-center gap-x-3 gap-y-6 sm:gap-x-8 sm:gap-y-10">
              {CLOUD_DOMAINS.map((domain, idx) => (
                <GlassFolder
                  key={domain.name}
                  label={domain.name}
                  meta={domain.meta}
                  hoverInfo={domain.hoverInfo}
                  techLogos={domain.techLogos}
                  art={domain.art}
                  seed={domain.seed}
                  tone={domain.tone}
                  files={domain.files}
                  action="none"
                  width={folderWidth}
                  appearDelay={idx * 80}
                  open={openingDomain?.name === domain.name || activeDomain?.name === domain.name}
                  onFolderClick={() => openDomainFlashcards(domain, 0)}
                  onFileSelect={(_file, fileIdx) => openDomainFlashcards(domain, fileIdx)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Socials Section */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 border-t border-[#D8E3F2]/70 dark:border-[#1E293B]">
          <div className="container mx-auto max-w-5xl">
            <div className="text-center max-w-xl mx-auto mb-10">
              <span className="section-tag mb-4 block mx-auto">Stay Connected</span>
              <h2
                className="text-4xl md:text-5xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider mb-3"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                Follow Our <span className="text-[#2B5797] dark:text-[#60A5FA]">Socials</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#232F3E]/80 dark:text-[#CBD5E1]/80">
                Catch event announcements, workshop recaps, and cloud builder spotlights on Instagram, LinkedIn, and Meetup.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-6 justify-items-center">
              <SocialCard
                name="Instagram"
                subtitle="@awsbuilders.vitb"
                gradient="bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF]"
                iconBg="bg-white/20"
                largeLogo={<InstagramIcon />}
                smallLogo={<InstagramIcon />}
                onClick={() => window.open("https://www.instagram.com/awsbuilders.vitb/", "_blank", "noopener,noreferrer")}
              />
              <SocialCard
                name="LinkedIn"
                subtitle="AWS Cloud Club — VIT Bhopal"
                gradient="bg-gradient-to-br from-[#0A66C2] to-[#004182]"
                iconBg="bg-white/20"
                largeLogo={<LinkedInIcon />}
                smallLogo={<LinkedInIcon />}
                onClick={() => window.open("https://www.linkedin.com/company/aws-cloud-club-vitbhopaluniveristy", "_blank", "noopener,noreferrer")}
              />
              <SocialCard
                name="Meetup"
                subtitle="AWS SBG — VIT Bhopal"
                gradient="bg-gradient-to-br from-[#F64060] to-[#B91C1C]"
                iconBg="bg-white/20"
                largeLogo={<MeetupIcon />}
                smallLogo={<MeetupIcon />}
                onClick={() => window.open("https://www.meetup.com/aws-sbg-at-vellore-institute-of-technology-bhopal/", "_blank", "noopener,noreferrer")}
              />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter onNavigate={onNavigate} />

      {/* Technology Flashcard Popup */}
      {activeDomain && currentTech && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 transition-opacity duration-300 ${modalVisible ? "opacity-100" : "opacity-0"
            }`}
          role="dialog"
          aria-modal="true"
          aria-label={`${activeDomain.name} technologies`}
          onClick={closeFlashcards}
        >
          <div
            className={`relative w-full max-w-md rounded-3xl bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] shadow-2xl overflow-hidden transition-all duration-300 ease-out ${modalVisible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-4"
              }`}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {/* Popup Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-[#D8E3F2]/70 dark:border-[#1E293B]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#2B5797] dark:text-[#60A5FA]">
                  {activeDomain.name}
                </p>
                <p className="text-xs text-[#232F3E]/70 dark:text-[#94A3B8]">
                  Card {cardIndex + 1} of {activeDomain.technologies.length} • Swipe or use arrows
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeFlashcards();
                }}
                aria-label="Close flashcard popup"
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F8FAFD] dark:bg-[#1E293B] text-[#1B2C4E] dark:text-[#E6EEF9] hover:bg-[#D8E3F2] dark:hover:bg-[#334A6E] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Flashcard Body (supports touch swipe & pointer drag) */}
            <div
              className="px-6 py-7 flex flex-col items-center text-center touch-pan-y select-none cursor-grab active:cursor-grabbing"
              style={{
                transform: `translateX(${dragOffsetX}px)`,
                transition: isDragging ? "none" : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              onPointerDown={(e) => {
                swipeStartX.current = e.clientX;
                setIsDragging(true);
              }}
              onPointerMove={(e) => {
                if (swipeStartX.current === null) return;
                setDragOffsetX(Math.max(-90, Math.min(90, e.clientX - swipeStartX.current)));
              }}
              onPointerUp={(e) => {
                if (swipeStartX.current === null) return;
                const dx = e.clientX - swipeStartX.current;
                swipeStartX.current = null;
                setIsDragging(false);
                setDragOffsetX(0);
                if (Math.abs(dx) < 32) return;
                const total = activeDomain.technologies.length;
                if (dx < 0) setCardIndex((i) => (i + 1) % total);
                else setCardIndex((i) => (i - 1 + total) % total);
              }}
              onPointerCancel={() => {
                swipeStartX.current = null;
                setIsDragging(false);
                setDragOffsetX(0);
              }}
            >
              <div className="w-24 h-24 rounded-2xl bg-[#F8FAFD] dark:bg-white/95 border border-[#D8E3F2] shadow-md flex items-center justify-center p-3 mb-5">
                <img
                  src={currentTech.icon}
                  alt={currentTech.name}
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              </div>
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#D8E3F2]/80 dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] mb-2">
                {currentTech.meta}
              </span>
              <h3
                className="text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wide mb-2"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                {currentTech.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#232F3E]/85 dark:text-[#CBD5E1] leading-relaxed min-h-[3.75rem]">
                {currentTech.description}
              </p>
            </div>

            {/* Controls & Technology Selector Strip */}
            <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  setCardIndex((i) => (i - 1 + activeDomain.technologies.length) % activeDomain.technologies.length)
                }
                aria-label="Previous technology"
                className="w-10 h-10 rounded-full border border-[#D8E3F2] dark:border-[#243554] bg-[#F8FAFD] dark:bg-[#162238] flex items-center justify-center text-[#1B2C4E] dark:text-[#E6EEF9] hover:border-[#2B5797] transition shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-2 overflow-x-auto py-1">
                {activeDomain.technologies.map((tech, idx) => (
                  <button
                    key={tech.name}
                    type="button"
                    onClick={() => setCardIndex(idx)}
                    aria-label={`View ${tech.name}`}
                    className={`w-9 h-9 rounded-xl p-1.5 bg-white border transition shrink-0 ${idx === cardIndex
                      ? "border-[#2B5797] ring-2 ring-[#2B5797]/30 scale-105"
                      : "border-[#D8E3F2] opacity-60 hover:opacity-100"
                      }`}
                  >
                    <img src={tech.icon} alt="" className="w-full h-full object-contain" draggable={false} />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setCardIndex((i) => (i + 1) % activeDomain.technologies.length)}
                aria-label="Next technology"
                className="w-10 h-10 rounded-full border border-[#D8E3F2] dark:border-[#243554] bg-[#F8FAFD] dark:bg-[#162238] flex items-center justify-center text-[#1B2C4E] dark:text-[#E6EEF9] hover:border-[#2B5797] transition shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AboutOverviewPage;
