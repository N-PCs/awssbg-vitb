import React, { useState } from "react";
import DockNavbar from "./DockNavbar";
import SponsorSection from "./SponsorSection";
import { apiClient } from "../lib/apiClient";
import type { EventRecord, SystemSettings } from "../shared/types";
import { getImageUrl, getServiceUrl } from "../utils/assets";
import "../styles/homepage.css";

interface HomepageProps {
  onNavigate: (page: string) => void;
  events: EventRecord[];
  settings: SystemSettings;
  onSelectEvent: (event: EventRecord) => void;
  onOpenGallery: () => void;
}

/* Torn-edge SVG divider component */
const TornEdge: React.FC<{ fillTop?: string; fillBottom?: string; flip?: boolean }> = ({
  fillTop = "#0a0a0a",
  fillBottom = "#111111",
  flip = false,
}) => (
  <div className="torn-edge" style={{ transform: flip ? "scaleY(-1)" : undefined }}>
    <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full">
      <path
        d="M0,0 L0,40 Q30,65 60,40 Q80,20 100,45 Q130,70 160,35 Q180,15 210,50 Q240,75 270,30 Q290,10 320,55 Q350,80 380,35 Q400,10 430,45 Q460,70 490,25 Q510,5 540,50 Q570,80 600,30 Q620,10 650,55 Q680,85 710,40 Q730,15 760,50 Q790,75 820,35 Q840,10 870,55 Q900,85 930,30 Q950,8 980,45 Q1010,72 1040,35 Q1060,15 1090,50 Q1120,80 1150,40 Q1170,20 1200,45 L1200,0 Z"
        fill={fillTop}
      />
      <path
        d="M0,120 L0,40 Q30,65 60,40 Q80,20 100,45 Q130,70 160,35 Q180,15 210,50 Q240,75 270,30 Q290,10 320,55 Q350,80 380,35 Q400,10 430,45 Q460,70 490,25 Q510,5 540,50 Q570,80 600,30 Q620,10 650,55 Q680,85 710,40 Q730,15 760,50 Q790,75 820,35 Q840,10 870,55 Q900,85 930,30 Q950,8 980,45 Q1010,72 1040,35 Q1060,15 1090,50 Q1120,80 1150,40 Q1170,20 1200,45 L1200,120 Z"
        fill={fillBottom}
      />
    </svg>
  </div>
);

const Homepage: React.FC<HomepageProps> = ({
  onNavigate,
  events,
  settings,
  onSelectEvent,
  onOpenGallery,
}) => {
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
        <svg className="w-5 h-5 text-[#8b5cf6]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
        </svg>
      ),
      text: "Work on real-world cloud projects using AWS"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#8b5cf6]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
      ),
      text: "Prepare for AWS certifications with guided mentoring"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#8b5cf6]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
        </svg>
      ),
      text: "Collaborate in a passionate tech community"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#8b5cf6]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
        </svg>
      ),
      text: "Join internal hackathons and cloud sprints"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#8b5cf6]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
        </svg>
      ),
      text: "Attend technical workshops by AWS experts and alumni"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#8b5cf6]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"></path>
        </svg>
      ),
      text: "Get access to global AWS student programs"
    },
    {
      icon: (
        <svg className="w-5 h-5 text-[#8b5cf6]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
          className="relative rounded-xl overflow-hidden cursor-pointer border border-[#1f1f1f] bg-[#0a0a0a] hover:border-[#8b5cf6] shadow-sm hover:shadow-lg hover:shadow-[#8b5cf6]/5 transition duration-200 group card-glow"
        >
          <div className="absolute inset-0 bg-cover bg-center opacity-[0.04]" style={{ backgroundImage: `url("${card.img}")` }}></div>
          {/* Domain header */}
          <div className="relative z-10 p-4 flex items-center gap-3">
            <div className="text-[#8b5cf6] flex-none bg-[#111] p-2.5 rounded-lg border border-[#1f1f1f] shadow-sm group-hover:scale-105 group-hover:border-[#8b5cf6]/30 transition-all duration-200">{card.icon}</div>
            <h3 className="text-white font-extrabold text-sm tracking-tight group-hover:text-[#a78bfa] transition-colors duration-150">{card.title}</h3>
          </div>
          {/* AWS Service chips */}
          <div className="relative z-10 px-4 pb-4 flex flex-wrap gap-2">
            {card.awsServices.map((svc, j) => (
              <div key={j} className="flex items-center gap-1.5 bg-[#111] border border-[#1f1f1f] rounded-md px-2 py-1 shadow-sm hover:border-[#8b5cf6]/50 transition-colors duration-150">
                <img src={svc.logo} alt={svc.name} className="w-4 h-4 object-contain flex-none" loading="lazy" />
                <span className="text-[11px] font-semibold text-[#aaa] whitespace-nowrap">{svc.name}</span>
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
        className="min-h-screen bg-[#0a0a0a] text-white flex flex-col"
        style={{ fontFamily: "'Montserrat', system-ui, sans-serif" }}
      >
        <DockNavbar onNavigate={onNavigate} currentPage="home" />

        <main className="flex-1 text-white min-w-0">

          {/* ══════════════════════════════════════════════════════════════
              HERO SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section
            id="home"
            className="relative min-h-[100vh] w-full flex items-center overflow-hidden pt-24 px-6 lg:px-12 noise-bg"
          >
            {/* Background Video */}
            <div className="absolute inset-0 w-full h-full z-0">
              <video className="w-full h-full object-cover opacity-30" autoPlay muted loop playsInline>
                <source src={getImageUrl("Video-246.mp4")} type="video/mp4" />
              </video>
              {/* Dark overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/60 via-[#0a0a0a]/40 to-[#0a0a0a]"></div>
              {/* Grid overlay */}
              <div
                className="absolute inset-0 opacity-[0.06]"
                style={{
                  backgroundImage: 'linear-gradient(rgba(139,92,246,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.2) 1px, transparent 1px)',
                  backgroundSize: '40px 40px',
                }}
              ></div>
            </div>

            <div className="relative z-10 max-w-7xl mx-auto w-full flex flex-col items-center text-center space-y-8 py-16">
              <div className="flex flex-col items-center">
                {/* Logo with mauve glow */}
                <div className="relative mb-6 mauve-glow">
                  <div className="absolute inset-0 bg-[#8b5cf6] blur-2xl opacity-20 rounded-full"></div>
                  <img
                    src={getImageUrl("logo.png")}
                    alt="AWS Club Logo"
                    className="relative w-28 h-28 object-contain border border-[#2a2a2a] bg-[#0a0a0a]/80 p-1.5 shadow-lg rounded-lg"
                  />
                </div>

                <h1
                  className="text-5xl sm:text-6xl lg:text-8xl text-white leading-[1.05] max-w-4xl uppercase tracking-wider"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                >
                  AWS Student <br />
                  <span className="bg-gradient-to-r from-[#8b5cf6] via-[#a78bfa] to-[#7c3aed] text-transparent bg-clip-text">
                    Builder Groups
                  </span>
                </h1>
              </div>

              <p className="text-sm sm:text-base md:text-lg text-[#999] leading-relaxed max-w-2xl font-medium">
                Connect with other students on campus. Empowering the next generation of cloud enthusiasts and developers. Dive deep into AWS services, network with peers, and build groundbreaking solutions.
              </p>
            </div>
          </section>

          {/* ── TORN EDGE: Hero → About ── */}
          <TornEdge fillTop="#0a0a0a" fillBottom="#111111" />

          {/* ══════════════════════════════════════════════════════════════
              ABOUT CLUB SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section id="about" className="py-16 px-6 lg:px-12 bg-[#111111] relative noise-bg">
            <div className="max-w-7xl mx-auto relative z-10">
              <h2 className="text-4xl text-white mb-10 uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>About Our Club</h2>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2 space-y-6">
                  <p className="text-base text-[#aaa] leading-relaxed">
                    The AWS Cloud Club is a vibrant community dedicated to exploring, learning, and mastering Amazon Web Services. Whether you're a beginner curious about cloud computing or an experienced developer looking to deepen your expertise, our club provides a supportive environment for growth.
                  </p>
                  <p className="text-base text-[#aaa] leading-relaxed">
                    We organize workshops, hackathons, guest lectures, and collaborative projects to help members gain hands-on experience and prepare for industry certifications. Our goal is to foster innovation and build a strong network of cloud professionals.
                  </p>
                </div>
                <div className="lg:col-span-1 space-y-6">
                  <div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-xl p-6 shadow-sm hover:border-[#2a2a2a] transition-colors">
                    <div className="text-[#8b5cf6] mb-4 bg-[#111] w-fit p-3 rounded-xl border border-[#1f1f1f]">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"></path>
                      </svg>
                    </div>
                    <h3 className="text-xl text-white mb-2 tracking-wide" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Cloud Innovation</h3>
                    <p className="text-sm text-[#888] leading-relaxed">Building tomorrow's solutions with today's technology.</p>
                  </div>

                  {/* FAQs */}
                  <div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-xl p-6 shadow-sm hover:border-[#2a2a2a] transition-colors">
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 pb-2 border-b border-[#1f1f1f]">FAQs</h4>
                    <div className="space-y-4">
                      <div>
                        <h5 className="text-sm font-bold text-white mb-1">Who can join an AWS Student Builder Group?</h5>
                        <p className="text-xs text-[#888] leading-relaxed">Open to any student enrolled in a post-secondary institution aged 18+ who is ready to build their tech future.</p>
                      </div>
                      <div>
                        <h5 className="text-sm font-bold text-white mb-1">Why should I join?</h5>
                        <p className="text-xs text-[#888] leading-relaxed">To work on real-world projects, prepare for AWS certifications, and gain mentorship from cloud experts.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ── TORN EDGE: About → Domains ── */}
          <TornEdge fillTop="#111111" fillBottom="#0a0a0a" />

          {/* ══════════════════════════════════════════════════════════════
              EXPLORE DOMAINS SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section id="explore-cloud" className="py-16 px-6 lg:px-12 bg-[#0a0a0a] relative grid-bg">
            <div className="max-w-7xl mx-auto relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center mb-12">
                <div className="lg:col-span-2 space-y-4">
                  <span className="section-tag">Our Domains</span>
                  <h2 className="text-4xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                    Explore the Domains We Focus On.
                  </h2>
                  <p className="text-base text-[#aaa] leading-relaxed">
                    Dive into the key areas our <span className="text-[#8b5cf6] font-semibold">AWS Club</span> specializes in —
                    from cloud infrastructure to cutting-edge AI and IoT solutions.
                  </p>
                </div>
                <div className="lg:col-span-1 flex justify-center lg:justify-end">
                  <div className="relative w-full max-w-sm aspect-video bg-[#050505] border border-[#1f1f1f] rounded-xl overflow-hidden shadow-sm">
                    <video className="w-full h-full object-cover opacity-80" autoPlay muted loop playsInline>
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

          {/* ── TORN EDGE: Domains → Why Join ── */}
          <TornEdge fillTop="#0a0a0a" fillBottom="#111111" />

          {/* ══════════════════════════════════════════════════════════════
              WHY JOIN SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section className="py-16 px-6 lg:px-12 bg-[#111111] relative noise-bg">
            <div className="max-w-7xl mx-auto relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2 space-y-6">
                  <span className="section-tag">Why Join?</span>
                  <h2 className="text-4xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Why AWS Builder Group?</h2>
                  <p className="text-base text-[#aaa] leading-relaxed">AWS Cloud Club is the best place to get a complete overview of recent insights and future trends in modern cloud development.</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {whyJoinItems.map((item, i) => (
                      <div key={i} className="flex items-start gap-3 bg-[#0a0a0a] p-4 border border-[#1f1f1f] rounded-xl shadow-sm hover:border-[#2a2a2a] hover:shadow transition-all duration-150">
                        <span className="flex-none bg-[#111] p-2 rounded-lg border border-[#1f1f1f] shadow-sm mt-0.5">{item.icon}</span>
                        <span className="text-sm text-[#aaa] font-medium leading-snug">{item.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Event Photo Gallery */}
                <div className="lg:col-span-1">
                  <div
                    onClick={onOpenGallery}
                    title="Click to open interactive gallery"
                    className="relative h-[37.5rem] overflow-hidden rounded-2xl border border-[#1f1f1f] hover:border-[#8b5cf6] cursor-pointer bg-[#0a0a0a] shadow-inner transition-colors"
                  >
                    <div className="scrolling-gallery flex flex-col gap-3 p-3">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
                        const ext = n === 6 ? "jpg" : "JPG";
                        return (
                          <div key={n} className="h-32 rounded-xl overflow-hidden relative flex-none border border-[#1f1f1f] shadow-sm">
                            <img src={getImageUrl(`${n}.${ext}`)} alt={`Gallery ${n}`} className="w-full h-full object-cover" loading="lazy" />
                            <div className="absolute inset-0 bg-black/20"></div>
                          </div>
                        );
                      })}
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
                        const ext = n === 6 ? "jpg" : "JPG";
                        return (
                          <div key={`dup-${n}`} className="h-32 rounded-xl overflow-hidden relative flex-none border border-[#1f1f1f] shadow-sm">
                            <img src={getImageUrl(`${n}.${ext}`)} alt={`Gallery ${n}`} className="w-full h-full object-cover" loading="lazy" />
                            <div className="absolute inset-0 bg-black/20"></div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ── TORN EDGE: Why Join → Events ── */}
          <TornEdge fillTop="#111111" fillBottom="#0a0a0a" />

          {/* ══════════════════════════════════════════════════════════════
              UPCOMING EVENTS SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section id="events" className="py-16 px-6 lg:px-12 bg-[#0a0a0a] relative grid-bg">
            <div className="max-w-7xl mx-auto relative z-10">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
                <div>
                  <span className="section-tag mb-3 block">Schedule</span>
                  <h2 className="text-4xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Upcoming Events</h2>
                </div>
                <button
                  onClick={() => onNavigate("recruitment")}
                  className="px-4 py-2 rounded-full bg-[#111] border border-[#2a2a2a] hover:border-[#8b5cf6] text-xs font-bold text-[#a78bfa] transition"
                >
                  {settings.isHiringOpen ? "Core Team Hiring Open →" : "Explore Core Team →"}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="bg-[#111] border border-[#1f1f1f] p-6 rounded-xl flex flex-col justify-between hover:border-[#8b5cf6] shadow-sm hover:shadow-lg hover:shadow-[#8b5cf6]/5 transition duration-200 card-glow"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="inline-block bg-[#8b5cf6]/10 text-[#a78bfa] text-xs font-bold px-2.5 py-0.5 rounded-full border border-[#8b5cf6]/20">
                          {ev.category}
                        </span>
                        <span className="text-[11px] font-bold text-[#888]">
                          {ev.registrationFee === 0 ? "Free" : `INR ${ev.registrationFee}`}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white mb-1">{ev.title}</h3>
                      <p className="text-xs text-[#666] font-bold mb-4">
                        {new Date(ev.startDate).toLocaleDateString()} | {ev.timeDisplay}
                      </p>
                      <p className="text-sm text-[#aaa] leading-relaxed mb-4">{ev.description}</p>
                      {ev.speakersList.length > 0 ? (
                        <div className="border-t border-[#1f1f1f] pt-4 mb-4">
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Featured Speakers</h4>
                          <ul className="text-xs text-[#888] space-y-1 list-disc pl-4">
                            {ev.speakersList.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      ) : ev.highlights.length > 0 ? (
                        <div className="border-t border-[#1f1f1f] pt-4 mb-4 space-y-2">
                          {ev.highlights.map((h) => (
                            <p key={h} className="text-xs text-[#888] leading-relaxed">{h}</p>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <button
                      onClick={() => onSelectEvent(ev)}
                      className="text-[#8b5cf6] hover:text-[#a78bfa] font-bold text-xs inline-flex items-center gap-1 mt-2"
                    >
                      Learn More & Register
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── TORN EDGE: Events → Team ── */}
          <TornEdge fillTop="#0a0a0a" fillBottom="#111111" />

          {/* ══════════════════════════════════════════════════════════════
              MEET THE BOARD SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section className="py-16 px-6 lg:px-12 bg-[#111111] relative noise-bg">
            <div className="max-w-7xl mx-auto relative z-10">
              <span className="section-tag mb-3 block text-center mx-auto">Leadership</span>
              <h2 className="text-4xl text-white text-center mb-12 uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Meet the Board</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                {[
                  { img: getImageUrl("akash.jpeg"), name: "Akash Kharabe", role: "President", desc: "AWS Cloud Club Captain" },
                  { img: getImageUrl("shreyansh.jpeg"), name: "Shreyansh Uttam", role: "Vice President", desc: "Fostering collaboration and supporting bold club goals." },
                  { img: getImageUrl("lakshya.jpeg"), name: "Lakshay Khtour", role: "General Secretary", desc: "Ensuring seamless execution behind the scenes for every initiative." },
                  { img: getImageUrl("navya.jpeg"), name: "Navya Srivastava", role: "Operational Lead", desc: "Orchestrating events and keeping the club running smoothly." },
                  { img: getImageUrl("yash.jpg"), name: "Yash Dhanraj Thakare", role: "Treasurer", desc: "Managing resources with integrity and fostering transparency." },
                ].map((member, i) => (
                  <div key={i} className="bg-[#0a0a0a] border border-[#1f1f1f] p-6 rounded-xl text-center flex flex-col items-center hover:border-[#8b5cf6] shadow-sm hover:shadow-lg hover:shadow-[#8b5cf6]/5 transition duration-200">
                    <div className="w-24 h-24 mb-4 rounded-full overflow-hidden border-2 border-[#2a2a2a] shadow-sm">
                      <img src={member.img} alt={member.name} className="object-cover w-full h-full" />
                    </div>
                    <h3 className="text-base font-bold text-white mb-0.5">{member.name}</h3>
                    <p className="text-xs font-bold text-[#8b5cf6] mb-3">{member.role}</p>
                    <p className="text-xs text-[#888] leading-relaxed">{member.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── TORN EDGE: Team → Sponsors ── */}
          <TornEdge fillTop="#111111" fillBottom="#111111" />

          {/* ══════════════════════════════════════════════════════════════
              SPONSOR REACH-OUT SECTION
          ══════════════════════════════════════════════════════════════ */}
          <SponsorSection events={events} />

          {/* ── TORN EDGE: Sponsors → Contact ── */}
          <TornEdge fillTop="#111111" fillBottom="#0a0a0a" />

          {/* ══════════════════════════════════════════════════════════════
              CONTACT SECTION
          ══════════════════════════════════════════════════════════════ */}
          <section id="contact" className="py-16 px-6 lg:px-12 bg-[#0a0a0a] relative">
            <div className="max-w-4xl mx-auto text-center space-y-8 relative z-10">
              <div>
                <span className="section-tag mb-3 block mx-auto">Contact</span>
                <h2 className="text-4xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Get in Touch</h2>
                <p className="text-sm text-[#888] mt-2">Have questions or want to learn more? Reach out to us!</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#111] border border-[#1f1f1f] p-6 rounded-xl shadow-sm hover:border-[#2a2a2a] transition duration-150">
                  <h3 className="text-base font-bold text-white mb-2">Email Us</h3>
                  <a href={`mailto:${settings.contactEmail}`} className="text-sm text-[#8b5cf6] font-bold hover:underline">
                    {settings.contactEmail}
                  </a>
                </div>
                <div className="bg-[#111] border border-[#1f1f1f] p-6 rounded-xl shadow-sm hover:border-[#2a2a2a] transition duration-150">
                  <h3 className="text-base font-bold text-white mb-3">Follow Us</h3>
                  <div className="flex justify-center space-x-4">
                    <a href="https://www.instagram.com/awscloudclub.vitb" className="text-[#666] hover:text-[#8b5cf6] transition duration-150" target="_blank" rel="noreferrer">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5A4.25 4.25 0 0 0 20.5 16.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM17.25 5.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z" /></svg>
                    </a>
                    <a href="https://www.linkedin.com/company/aws-cloud-club-vitbhopaluniveristy/" className="text-[#666] hover:text-[#8b5cf6] transition duration-150" target="_blank" rel="noreferrer">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                    </a>
                  </div>
                </div>
              </div>

              <div className="bg-[#111] border border-[#1f1f1f] rounded-xl p-6 text-left">
                <h3 className="text-base font-bold text-white mb-3">Send Us a Direct Message</h3>
                {contactSent ? (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex justify-between items-center">
                    <span>Message received! Our team will get back to you soon.</span>
                    <button onClick={() => setContactSent(false)} className="underline">Send another</button>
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
                    {contactErr && <p className="sm:col-span-2 text-xs text-red-400">{contactErr}</p>}
                    <input
                      required
                      placeholder="Your Name *"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Your Email *"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                    />
                    <input
                      required
                      placeholder="Subject *"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                    />
                    <textarea
                      required
                      minLength={10}
                      rows={3}
                      placeholder="Your Message (10+ characters) *"
                      value={contactBody}
                      onChange={(e) => setContactBody(e.target.value)}
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                    />
                    <div className="sm:col-span-2 flex justify-end">
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-lg bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold transition"
                      >
                        Send Message
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </section>

          {/* ══════════════════════════════════════════════════════════════
              FOOTER
          ══════════════════════════════════════════════════════════════ */}
          <footer className="bg-[#050505] border-t border-[#1f1f1f] py-8 px-4 text-center text-[#666] text-xs">
            <div className="max-w-7xl mx-auto space-y-3">
              <div className="flex flex-wrap justify-center gap-4 text-[11px] font-semibold text-[#888]">
                <button onClick={() => onNavigate("events")} className="hover:text-[#a78bfa]">Events</button>
                <button onClick={() => onNavigate("recruitment")} className="hover:text-[#a78bfa]">Recruitment</button>
                <button onClick={() => onNavigate("sponsors")} className="hover:text-[#a78bfa]">Sponsor Us</button>
                <button onClick={() => onNavigate("about")} className="hover:text-[#a78bfa]">Team</button>
                <button onClick={() => onNavigate("admin")} className="hover:text-[#a78bfa]">Management Portal</button>
              </div>
              <p>&copy; {new Date().getFullYear()} AWS Student Builder Group. All rights reserved.</p>
              <p>Designed with <span className="text-[#8b5cf6]">&hearts;</span> for cloud enthusiasts.</p>
            </div>
          </footer>
        </main>
      </div>
    </>
  );
};

export default Homepage;
