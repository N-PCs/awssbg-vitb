import React, { useState } from "react";
import DockNavbar from "./DockNavbar";
import SiteFooter from "./SiteFooter";
import { getImageUrl } from "../utils/assets";
import "../styles/about.css";

interface TeamMember {
  id: number;
  name: string;
  role: string;
}

interface AboutProps {
  onNavigate: (page: string) => void;
}

const About: React.FC<AboutProps> = ({ onNavigate }) => {
  const [hoveredMember, setHoveredMember] = useState<TeamMember | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  const teamMembers: TeamMember[] = [
    { id: 1, name: "Rishav Raj", role: "Member" },
    { id: 2, name: "Shivang Mishra", role: "Content Lead" },
    { id: 3, name: "Ayushi Sharma", role: "Content Co-Lead" },
    { id: 4, name: "Harshita Sonwani", role: "Member" },
    { id: 5, name: "Yogesh Sahu", role: "Member" },
    { id: 6, name: "Neel Pandey", role: "Member" },
    { id: 7, name: "Prathmay Awasthi", role: "Lead" },
    { id: 8, name: "Aadya Chauhan", role: "Member" },
    { id: 9, name: "Rishika Sinha", role: "Member" },
    { id: 10, name: "Aryan Kumar", role: "Member" },
    { id: 11, name: "Veedushi Jain", role: "Member" },
    { id: 12, name: "Ishita Gautam", role: "Member" },
    { id: 13, name: "Riya Shukla", role: "Member" },
    { id: 14, name: "Mansaa Kohli", role: "Member" },
    { id: 15, name: "Vaishnavi Tiwari", role: "Co-Lead" },
    { id: 16, name: "Harshitha GG", role: "Lead" },
    { id: 17, name: "Aryamaan Singh Chandel", role: "Member" },
    { id: 18, name: "Aditya Nagathan", role: "Member" },
    { id: 19, name: "Navya Gupta", role: "Member" },
    { id: 20, name: "Keyuri Nathwani", role: "Member" },
    { id: 21, name: "Arushi Wadhwa", role: "Member" },
    { id: 22, name: "Sarthak patil", role: "Member" },
    { id: 23, name: "Arsh Bakshi", role: "Member" },
    { id: 24, name: "Mekhla Singh", role: "Member" },
    { id: 25, name: "Adarsh Patel", role: "Co-Lead" },
    { id: 26, name: "Ayush Patel", role: "Lead" },
    { id: 27, name: "Shivam Singh", role: "Member" },
    { id: 28, name: "Manik Pandey", role: "Member" },
    { id: 29, name: "Niharika Chauhan", role: "Member" },
    { id: 30, name: "Nikhil Tiwari", role: "Member" },
    { id: 31, name: "Kanishka Agrawal", role: "Member" },
    { id: 32, name: "Aastha Adhikari", role: "Lead" },
    { id: 33, name: "Pranjal Pandey", role: "Co-Lead" },
    { id: 34, name: "Shreya Gupta", role: "Member" },
  ];

  const handleMouseEnter = (member: TeamMember | undefined, event: React.MouseEvent) => {
    if (!member) return;
    setHoveredMember(member);
    setMousePosition({ x: event.clientX, y: event.clientY });
  };

  const handleMouseMove = (event: React.MouseEvent) => {
    if (hoveredMember) {
      setMousePosition({ x: event.clientX, y: event.clientY });
    }
  };

  const handleMouseLeave = () => {
    setHoveredMember(null);
  };

  const teamSections = [
  { title: "Technical Team", image: getImageUrl("techteam.png"), members: [4, 5, 6, 7, 8, 9] },
  { title: "Design Team", image: getImageUrl("designteam.png"), members: [10, 11, 12, 13, 14, 15, 16, 17, 18] },
  { title: "Event Management Team", image: getImageUrl("event team .png"), members: [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29] },
  { title: "PR and Outreach Team", image: getImageUrl("pr team.png"), members: [30, 31, 32, 33] },
  ];

  const hotspotPositions: Record<string, { left: string; top: string; width: string; height: string }[]> = {
    "Content Team": [
      { left: "25%", top: "44%", width: "17%", height: "25%" },
      { left: "32%", top: "60%", width: "15%", height: "25%" },
      { left: "55%", top: "58%", width: "12%", height: "25%" },
      { left: "68%", top: "40%", width: "15%", height: "25%" },
    ],
    "Technical Team": [
      { left: "20%", top: "48%", width: "5%", height: "18%" },
      { left: "18%", top: "62%", width: "10%", height: "25%" },
      { left: "35%", top: "58%", width: "15%", height: "25%" },
      { left: "60%", top: "60%", width: "15%", height: "20%" },
      { left: "70%", top: "80%", width: "15%", height: "25%" },
      { left: "72%", top: "55%", width: "15%", height: "20%" },
    ],
    "Design Team": [
      { left: "8%", top: "43%", width: "14%", height: "22%" },
      { left: "30%", top: "40%", width: "10%", height: "20%" },
      { left: "18%", top: "58%", width: "18%", height: "20%" },
      { left: "25%", top: "80%", width: "6%", height: "10%" },
      { left: "25%", top: "50%", width: "15%", height: "25%" },
      { left: "50%", top: "45%", width: "15%", height: "25%" },
      { left: "62%", top: "72%", width: "20%", height: "28%" },
      { left: "75%", top: "60%", width: "15%", height: "20%" },
      { left: "70%", top: "40%", width: "10%", height: "20%" },
    ],
    "Event Management Team": [
      { left: "20%", top: "40%", width: "10%", height: "15%" },
      { left: "30%", top: "42%", width: "10%", height: "25%" },
      { left: "15%", top: "50%", width: "15%", height: "15%" },
      { left: "15%", top: "60%", width: "8%", height: "10%" },
      { left: "14%", top: "80%", width: "15%", height: "25%" },
      { left: "40%", top: "60%", width: "10%", height: "10%" },
      { left: "50%", top: "50%", width: "20%", height: "35%" },
      { left: "70%", top: "80%", width: "10%", height: "15%" },
      { left: "75%", top: "65%", width: "15%", height: "25%" },
      { left: "65%", top: "40%", width: "10%", height: "18%" },
      { left: "72%", top: "40%", width: "15%", height: "10%" },
    ],
    "PR and Outreach Team": [
      { left: "12%", top: "44%", width: "15%", height: "25%" },
      { left: "32%", top: "60%", width: "15%", height: "25%" },
      { left: "55%", top: "58%", width: "15%", height: "20%" },
      { left: "70%", top: "40%", width: "15%", height: "25%" },
    ],
  };

  const safeViewportW = typeof window !== "undefined" ? window.innerWidth : 1024;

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
            {teamSections.map((section) => (
              <div key={section.title} className="mb-14 sm:mb-16">
                <h2
                  className="text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] text-center mb-6 sm:mb-8 uppercase tracking-wider"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                >
                  {section.title}
                </h2>
                <div className="max-w-4xl mx-auto space-y-3">
                  <div className="relative mx-auto bg-[#D8E3F2]/50 dark:bg-[#162238] rounded-2xl overflow-hidden border border-[#8A9EBC]/45 dark:border-[#243554] max-w-4xl w-full shadow-sm hover:border-[#2B5797] dark:hover:border-[#60A5FA] transition-colors duration-200">
                    <div className="relative">
                      <img
                        src={section.image}
                        alt={section.title}
                        className="w-full h-auto object-contain"
                        style={{ maxHeight: "700px" }}
                        loading="lazy"
                      />
                      {hotspotPositions[section.title]?.map((pos, i) => {
                        const member = teamMembers[section.members[i]];
                        return (
                          <button
                            key={i}
                            type="button"
                            aria-label={member ? `${member.name} — ${member.role}` : "Team member"}
                            className="absolute cursor-pointer hover:bg-[#2B5797]/15 focus:bg-[#2B5797]/20 rounded transition-colors duration-150"
                            style={{
                              left: pos.left,
                              top: pos.top,
                              width: pos.width,
                              height: pos.height,
                            }}
                            onMouseEnter={(e) => handleMouseEnter(member, e)}
                            onMouseMove={handleMouseMove}
                            onMouseLeave={handleMouseLeave}
                            onClick={(e) => handleMouseEnter(member, e)}
                          />
                        );
                      })}
                    </div>
                  </div>
                  {/* Mobile-friendly member badges below photo */}
                  <div className="flex flex-wrap justify-center gap-1.5 md:hidden">
                    {section.members.map((memberIdx) => {
                      const m = teamMembers[memberIdx];
                      if (!m) return null;
                      return (
                        <span
                          key={m.id}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] text-[#1B2C4E] dark:text-[#E6EEF9]"
                        >
                          {m.name} <span className="text-[#2B5797] dark:text-[#60A5FA] font-semibold">({m.role})</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}

            {hoveredMember && (
              <div
                className="fixed z-50 bg-[#F8FAFD]/95 dark:bg-[#162238]/95 border border-[#8A9EBC]/60 dark:border-[#334A6E] rounded-xl px-4 py-3 shadow-xl shadow-[#1B2C4E]/15 backdrop-blur-sm pointer-events-none"
                style={{
                  left: `${Math.min(mousePosition.x + 15, safeViewportW - 200)}px`,
                  top: `${Math.max(mousePosition.y - 60, 10)}px`,
                }}
              >
                <h3 className="text-base font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">{hoveredMember.name}</h3>
                <p className="text-xs font-bold text-[#2B5797] dark:text-[#60A5FA] mt-0.5">{hoveredMember.role}</p>
              </div>
            )}
          </div>
        </section>
      </main>
      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};

export default About;
