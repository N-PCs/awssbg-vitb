import React from "react";
import DockNavbar from "./DockNavbar";
import SiteFooter from "./SiteFooter";
import { getImageUrl } from "../utils/assets";
import adminBoardImg from "../assets/images/Team_Collage_Admin_Panel.png";
import technicalTeamImg from "../assets/images/technical-team.png";
import "../styles/about.css";

interface AboutProps {
  onNavigate: (page: string) => void;
}

const TEAM_SECTIONS = [
  { title: "Technical Team", image: technicalTeamImg },
  { title: "Design Team", image: getImageUrl("designteam.png") },
  { title: "Event Management Team", image: getImageUrl("event team .png") },
  { title: "PR and Outreach Team", image: getImageUrl("pr team.png") },
];

const About: React.FC<AboutProps> = ({ onNavigate }) => {
  return (
    <div
      className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] flex flex-col"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      <DockNavbar onNavigate={onNavigate} currentPage="about" />

      <main className="flex-1 min-w-0 pt-20">
        {/* Admin Board Section */}
        <section className="py-12 sm:py-16 px-4 sm:px-6">
          <div className="container mx-auto max-w-7xl">
            <span className="section-tag mb-4 block text-center mx-auto">Leadership</span>
            <h2
              className="text-4xl md:text-5xl text-center mb-10 sm:mb-16 text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Admin <span className="text-[#2B5797] dark:text-[#60A5FA]">Board</span>
            </h2>

            <div className="w-fit max-w-4xl mx-auto">
              <div className="bg-[#D8E3F2]/50 dark:bg-[#162238] rounded-2xl overflow-hidden border border-[#8A9EBC]/45 dark:border-[#243554] shadow-sm">
                <img
                  src={adminBoardImg}
                  alt="AWS SBG Admin Board Members"
                  className="block max-w-full w-auto h-auto max-h-[700px]"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Team Sections */}
        <section className="pb-16 px-4 sm:px-6">
          <div className="container mx-auto max-w-7xl">
            {TEAM_SECTIONS.map((section) => (
              <div key={section.title} className="mb-14 sm:mb-16">
                <h2
                  className="text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] text-center mb-6 sm:mb-8 uppercase tracking-wider"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                >
                  {section.title}
                </h2>
                <div className="max-w-4xl mx-auto">
                  <div className="relative mx-auto bg-[#D8E3F2]/50 dark:bg-[#162238] rounded-2xl overflow-hidden border border-[#8A9EBC]/45 dark:border-[#243554] max-w-4xl w-full shadow-sm">
                    <img
                      src={section.image}
                      alt={section.title}
                      className="w-full h-auto object-contain"
                      style={{ maxHeight: "700px" }}
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};

export default About;
