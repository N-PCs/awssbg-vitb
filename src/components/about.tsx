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
    { id: 2, name: "Aditya Nagathan", role: "General Secretary" },
    { id: 3, name: "Arsh Bakshi", role: "Joint Secretary" },
    { id: 4, name: "Navya Gupta", role: "Operational Lead" },
    { id: 5, name: "Navya Srivastava" , role: "Board Member" },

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
    { id: 19, name: "Uchit Jain", role: "Member" },

    // PR and Outreach Team
    { id: 20, name: "Aarya Kishor Jadhav", role: " Team Lead" },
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
        // Poster order: top row left-to-right, then bottom row left-to-right
        members: [5, 8, 9, 6, 7, 10],
    },
    {
        title: "Design Team",
        image: getImageUrl("designteam.png"),
        // Poster order: left-to-right
        members: [25, 24],
    },
    {
        title: "Event Management Team",
        image: getImageUrl("event team .png"),
        // Poster order: top row left-to-right, then bottom row left-to-right
        members: [17, 19, 12, 13, 15, 18, 14, 11, 16],
    },
    {
        title: "PR and Outreach Team",
        image: getImageUrl("pr team.png"),
        // Poster order: left-to-right
        members: [22, 20, 23, 21],
    },
];
  
 const hotspotPositions: Record<
  string,
  { left: string; top: string; width: string; height: string }[]
> = {
  "Technical Team": [
    // Top row: Neel, Naiteek, Akshat
    { left: "36.1%", top: "9.7%", width: "18%", height: "38.1%" },
    { left: "56.8%", top: "7.2%", width: "17.4%", height: "38.2%" },
    { left: "77.3%", top: "9.8%", width: "19.4%", height: "38%" },

    // Bottom row: Aryan, Sanskruti, Nityay
    { left: "31.4%", top: "52.9%", width: "17.6%", height: "38.6%" },
    { left: "52%", top: "55.8%", width: "18.3%", height: "38.2%" },
    { left: "72.7%", top: "52.9%", width: "18%", height: "38.6%" },
  ],

  "PR and Outreach Team": [
    // Left-to-right: Janani, Aarya, Shaurya, Pranshu
    { left: "3.7%", top: "31.4%", width: "21.7%", height: "63.3%" },
    { left: "27.3%", top: "31.4%", width: "22.1%", height: "63.3%" },
    { left: "51.3%", top: "31.4%", width: "22.1%", height: "63.3%" },
    { left: "75.4%", top: "31.4%", width: "21.6%", height: "63.3%" },
  ],

  "Event Management Team": [
    // Top row: Pratha, Uchit, Agrima, Mekhla, Aryan
    { left: "2.4%", top: "20.2%", width: "17.8%", height: "37.2%" },
    { left: "21.8%", top: "20.2%", width: "17.8%", height: "37.2%" },
    { left: "41.2%", top: "20.2%", width: "17.7%", height: "37.2%" },
    { left: "60.5%", top: "20.2%", width: "17.7%", height: "37.2%" },
    { left: "79.8%", top: "20.2%", width: "17.7%", height: "37.2%" },

    // Bottom row: Aman, Mahee, Devansh, Yuvank
    { left: "2.5%", top: "60.4%", width: "22.5%", height: "36.2%" },
    { left: "26.7%", top: "60.4%", width: "22.5%", height: "36.2%" },
    { left: "50.8%", top: "60.4%", width: "22.5%", height: "36.2%" },
    { left: "74.8%", top: "60.4%", width: "22.5%", height: "36.2%" },
  ],

  "Design Team": [
    // Left-to-right: Manasvi, Gayatri
    { left: "47%", top: "10.5%", width: "25.4%", height: "79.6%" },
    { left: "73.6%", top: "15.3%", width: "23.3%", height: "75%" },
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
    role: "Operational Lead",
    desc: "Contributing to the leadership and direction of the team.",
  },
  {
    img: getTmageUrl("navya-srivastava.png"),
    name: "Navya Srivastava",
    role: "Board Member",
    desc: "Supporting the leadership team in guiding the club’s vision, decisions, and initiatives.”,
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
                            onMouseEnter={(e) => handleMouseEnter(teamMembers[section.members[i] - 1], e)}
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

          </div>
        </section>
      </main>
    </div>
  </>
  );
};

export default About;

   
          
