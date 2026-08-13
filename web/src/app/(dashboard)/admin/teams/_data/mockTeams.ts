import { MOCK_STAFF, type StaffMember } from "../../staff/_data/mockStaff";

export interface TeamMember {
  staffId: string;
  staff: StaffMember;
}

export interface Team {
  id: string;
  name: string;
  members: TeamMember[];
  createdAt: string;
}

export const MOCK_TEAMS: Team[] = [
  {
    id: "team1",
    name: "Equipa AV Principal",
    createdAt: "2024-11-10",
    members: [
      { staffId: "s1", staff: MOCK_STAFF.find((s) => s.id === "s1")! },
      { staffId: "s3", staff: MOCK_STAFF.find((s) => s.id === "s3")! },
      { staffId: "s4", staff: MOCK_STAFF.find((s) => s.id === "s4")! },
      { staffId: "s11", staff: MOCK_STAFF.find((s) => s.id === "s11")! },
    ],
  },
  {
    id: "team2",
    name: "Equipa de Logística",
    createdAt: "2024-12-01",
    members: [
      { staffId: "s5", staff: MOCK_STAFF.find((s) => s.id === "s5")! },
      { staffId: "s9", staff: MOCK_STAFF.find((s) => s.id === "s9")! },
      { staffId: "s8", staff: MOCK_STAFF.find((s) => s.id === "s8")! },
    ],
  },
  {
    id: "team3",
    name: "Equipa Criativa",
    createdAt: "2025-01-15",
    members: [
      { staffId: "s6", staff: MOCK_STAFF.find((s) => s.id === "s6")! },
      { staffId: "s2", staff: MOCK_STAFF.find((s) => s.id === "s2")! },
    ],
  },
  {
    id: "team4",
    name: "Equipa de Galas",
    createdAt: "2025-03-20",
    members: [
      { staffId: "s10", staff: MOCK_STAFF.find((s) => s.id === "s10")! },
      { staffId: "s1", staff: MOCK_STAFF.find((s) => s.id === "s1")! },
      { staffId: "s3", staff: MOCK_STAFF.find((s) => s.id === "s3")! },
      { staffId: "s4", staff: MOCK_STAFF.find((s) => s.id === "s4")! },
      { staffId: "s5", staff: MOCK_STAFF.find((s) => s.id === "s5")! },
      { staffId: "s6", staff: MOCK_STAFF.find((s) => s.id === "s6")! },
    ],
  },
];
