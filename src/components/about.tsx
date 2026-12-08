
import React from "react";
import DockNavbar from "./DockNavbar";
import { getImageUrl } from "../utils/assets";
import "../styles/about.css";

interface AboutProps {
  onNavigate: (page: string) => void;
}

const About: React.FC<AboutProps> = ({ onNavigate }) => {
  const teamSections = [
    {
      title: "Technical Team",
      image: getImageUrl("technical-team.png"),
    },
    {
      title: "Design Team",
      image: getImageUrl("designteam.png"),
    },
    {
      title: "Event Management Team",
      image: getImageUrl("event team .png"),
    },
    {
      title: "PR and Outreach Team",
      image: getImageUrl("pr team.png"),
    },
  ];

  return (
    <>
      <div
        className="min-h-screen bg-[#F8FAFD] text-[#1B2C4E] flex flex-col"
        style={{ fontFamily: "'Montserrat', system-ui, sans-serif" }}
      >
        <DockNavbar onNavigate={onNavigate} currentPage="about" />

        <main className="flex-1 min-w-0 pt-20">

          {/* Admin Board Section */}
          <section className="py-16 px-4">
            <div className="container mx-auto max-w-7xl">
              <span className="section-tag mb-4 block text-center mx-auto">
                Leadership
              </span>

              <h2
                className="text-4xl md:text-5xl text-center mb-16 text-[#1B2C4E] uppercase tracking-wider"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                Admin{" "}
                <span className="text-[#2B5797]">Board</span>
              </h2>

              <div className="max-w-4xl mx-auto">
                <div className="bg-[#D8E3F2]/50 rounded-2xl overflow-hidden border border-[#8A9EBC]/45 shadow-sm">
                  <img
                    src={getImageUrl("Team_Collage_Admin_Panel.png")}
                    alt="AWS SBG Admin Board Members"
                    className="w-full h-auto object-contain"
                    style={{ maxHeight: "700px" }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Team Sections */}
          <section className="pb-16 px-4">
            <div className="container mx-auto max-w-7xl">
              {teamSections.map((section) => (
                <div key={section.title} className="mb-16">
                  <h2
                    className="text-3xl text-[#1B2C4E] text-center mb-8 uppercase tracking-wider"
                    style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                  >
                    {section.title}
                  </h2>

                  <div className="max-w-4xl mx-auto">
                    <div className="mx-auto bg-[#D8E3F2]/50 rounded-2xl overflow-hidden border border-[#8A9EBC]/45 max-w-4xl w-full shadow-sm">
                      <img
                        src={section.image}
                        alt={section.title}
                        className="w-full h-auto object-contain"
                        style={{ maxHeight: "700px" }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

        </main>
      </div>
    </>
  );
};

export default About;
