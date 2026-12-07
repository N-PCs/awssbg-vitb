import React, { useState } from "react";
import DockNavbar from "./DockNavbar";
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
    // Board
    { id: 1, name: "Shreyansh Uttam", role: "Team Leader" },
    { id: 2, name: "Aditya Naganathan", role: "General Secretary" },
    { id: 3, name: "Arsh Bakshi", role: "Joint Secretary" },
    { id: 4, name: "Navya Gupta", role: "Operational Lead" },

    // Technical Team
    { id: 5, name: "Neel Pandey", role: "Technical Team Lead" },
    { id: 6, name: "Aryan Kumar", role: "Member" },
    { id: 7, name: "Sanskruti Chanekar", role: "Member" },
    { id: 8, name: "Naiteek Papriwal", role: "Student Coordinator" },
    { id: 9, name: "Akshat Mishra", role: "Member" },
    { id: 10, name: "Nityay Bhavsar", role: "Member" },

    // Event Management Team
    { id: 11, name: "Devansh Bansal", role: "Member" },
    { id: 12, name: "Agrima Pandey", role: "Member" },
    { id: 13, name: "Mekhla Singh", role: "Member" },
    { id: 14, name: "Mahee Pramodji Kotecha", role: "Member" },
    { id: 15, name: "Aryan Agarwal", role: "Member" },
    { id: 16, name: "Yuvank Bhargava", role: "Member" },
    { id: 17, name: "Pratha Jain", role: "Member" },
    { id: 18, name: "Aman Ankur", role: "Member" },
    { id: 19, name: "Uchit", role: "Member" },

    // PR and Outreach Team
    { id: 20, name: "Aarya Kishor Jadhav", role: "Lead" },
    { id: 21, name: "Pranshu Pedgaonkar", role: "Member" },
    { id: 22, name: "Janani B", role: "Member" },
    { id: 23, name: "Shaurya Mishra", role: "Member" },

    // Design Team
    { id: 24, name: "Gayatri Palodkar", role: "Member" },
    { id: 25, name: "Manasvi Nayak", role: "Member" },
];

  const handleMouseEnter = (member: TeamMember, event: React.MouseEvent) => {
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
    {
        title: "Technical Team",
        image: getImageUrl("technical-team.png"),
        members: [5, 6, 7, 8, 9, 10],
    },
    {
        title: "Design Team",
        image: getImageUrl("designteam.png"),
        members: [24, 25],
    },
    {
        title: "Event Management Team",
        image: getImageUrl("event team .png"),
        members: [11, 12, 13, 14, 15, 16, 17, 18, 19],
    },
    {
        title: "PR and Outreach Team",
        image: getImageUrl("pr team.png"),
        members: [20, 21, 22, 23],
    },
];

  const hotspotPositions: Record<string, { left: string; top: string; width: string; height: string }[]> = {
    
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

  return (
    <>
      <div className="min-h-screen bg-[#F8FAFD] text-[#1B2C4E] flex flex-col" style={{ fontFamily: "'Montserrat', system-ui, sans-serif" }}>
        <DockNavbar onNavigate={onNavigate} currentPage="about" />

        <main className="flex-1 min-w-0 pt-20">
          {/* Admin Board Section */}
          <section className="py-16 px-4">
            <div className="container mx-auto max-w-7xl">
              <span className="section-tag mb-4 block text-center mx-auto">Leadership</span>
              <h2 className="text-4xl md:text-5xl text-center mb-16 text-[#1B2C4E] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Admin{" "}
                <span className="text-[#2B5797]">
                  Board
                </span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 justify-items-center">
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
    img: getImageUrl("navya-gupta.jpg"),
    name: "Navya Gupta",
    role: "Operatinal Lead ",
    desc: "Contributing to the leadership and direction of the team.",
  },
].map((member, i) => (
                
  
 
                  <div key={i} className="bg-white border border-[#D8E3F2] p-6 rounded-xl text-center w-full max-w-xs flex flex-col items-center hover:border-[#2B5797] shadow-sm hover:shadow-lg hover:shadow-[#2B5797]/10 transition duration-200 transform hover:-translate-y-1">
                    <div className="w-32 h-32 mb-4 rounded-full overflow-hidden border-2 border-[#8A9EBC]/60 shadow-sm">
                      <img src={member.img} alt={member.name} className="object-cover w-full h-full" />
                    </div>
                    <h3 className="text-xl text-[#1B2C4E] mb-1 tracking-wide" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>{member.name}</h3>
                    <p className="text-sm font-bold text-[#2B5797] mb-2">{member.role}</p>
                    <p className="text-xs text-[#232F3E]/80 leading-relaxed">{member.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Team Sections */}
          <section className="pb-16 px-4">
            <div className="container mx-auto max-w-7xl">
              {teamSections.map((section) => (
                <div key={section.title} className="mb-16">
                  <h2 className="text-3xl text-[#1B2C4E] text-center mb-8 uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>{section.title}</h2>
                  <div className="max-w-4xl mx-auto">
                    <div className="relative mx-auto bg-[#D8E3F2]/50 rounded-2xl overflow-hidden border border-[#8A9EBC]/45 max-w-4xl w-full shadow-sm hover:border-[#2B5797] transition-colors duration-200">
                      <div className="relative">
                        <img
                          src={section.image}
                          alt={section.title}
                          className="w-full h-auto object-contain"
                          style={{ maxHeight: "700px" }}
                        />
                        {hotspotPositions[section.title]?.map((pos, i) => (
                          <div
                            key={i}
                            className="absolute cursor-pointer hover:bg-[#2B5797]/15 rounded transition-colors duration-150"
                            style={{
                              left: pos.left,
                              top: pos.top,
                              width: pos.width,
                              height: pos.height,
                            }}
                            onMouseEnter={(e) => handleMouseEnter(teamMembers[section.members[i]], e)}
                            onMouseMove={handleMouseMove}
                            onMouseLeave={handleMouseLeave}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

            {hoveredMember && (
  <div
    className="fixed z-50 bg-[#F8FAFD]/95 border border-[#8A9EBC]/60 rounded-xl px-4 py-3 shadow-xl shadow-[#1B2C4E]/15 backdrop-blur-sm"
    style={{
      left: `${Math.min(mousePosition.x + 15, window.innerWidth - 220)}px`,
      top: `${Math.max(
        Math.min(mousePosition.y - 60, window.innerHeight - 90),
        10
      )}px`,
      pointerEvents: "none",
    }}
  >
    <h3 className="text-base font-bold text-[#1B2C4E]">
      {hoveredMember.name}
    </h3>
    <p className="text-xs font-bold text-[#2B5797] mt-0.5">
      {hoveredMember.role}
    </p>
  </div>
)}
};

export default About;
