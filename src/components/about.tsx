import React from "react";
import DockNavbar from "./DockNavbar";
import SiteFooter from "./SiteFooter";
import { getImageUrl } from "../utils/assets";
import "../styles/about.css";

interface AboutProps {
  onNavigate: (page: string) => void;
}

const TEAM_SECTIONS = [
  { title: "Technical Team", image: getImageUrl("techteam.png") },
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

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5 sm:gap-6 justify-items-center">
              {[
                {
                  img: getImageUrl("shreyansh.png"),
                  name: "Shreyansh Uttam",
                  role: "Team Leader",
                  desc: "Leading the AWS Student Builder Group.",
                },
                {
                  img: getImageUrl("aditya-naganathan.png"),
                  name: "Aditya Naganathan",
                  role: "General Secretary",
                  desc: "Coordinating the team's initiatives and operations.",
                },
                {
                  img: getImageUrl("arsh.png"),
                  name: "Arsh Bakshi",
                  role: "Joint Secretary",
                  desc: "Supporting coordination and team activities.",
                },
                {
                  img: getImageUrl("navya-shrivastava.png"),
                  name: "Navya Shrivastava",
                  role: "Board Member",
                  desc: "Contributing to the leadership and direction of the team.",
                },
              ].map((member, i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-6 rounded-xl text-center w-full max-w-xs flex flex-col items-center hover:border-[#2B5797] dark:hover:border-[#60A5FA] shadow-sm hover:shadow-lg hover:shadow-[#2B5797]/10 transition duration-200 transform hover:-translate-y-1"
                >
                  <div className="w-28 h-28 sm:w-32 sm:h-32 mb-4 rounded-full overflow-hidden border-2 border-[#8A9EBC]/60 dark:border-[#334A6E] shadow-sm">
                    <img src={member.img} alt={member.name} className="object-cover w-full h-full" loading="lazy" />
                  </div>
                  <h3 className="text-xl text-[#1B2C4E] dark:text-[#E6EEF9] mb-1 tracking-wide" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                    {member.name}
                  </h3>
                  <p className="text-sm font-bold text-[#2B5797] dark:text-[#60A5FA] mb-2">{member.role}</p>
                  <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">{member.desc}</p>
                </div>
              ))}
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
