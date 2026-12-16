import { ItineraryComposerAgent } from "@/agents/itineraryComposerAgent";
import { createSession, resetStore, updateSession } from "@/lib/agentic/sessionStore";
import { GuaranteedJsonEngine } from "@/app/api/gemini/itinerary-generator/lib/guaranteedJsonEngine";
import { handleItineraryProcessing } from "@/app/api/gemini/itinerary-generator/lib/responseHandler";
import { buildDetailedPrompt } from "@/app/api/gemini/itinerary-generator/lib/contextBuilder";

jest.mock("@/app/api/gemini/itinerary-generator/lib/contextBuilder", () => ({
  buildDetailedPrompt: jest.fn(() => "COMPOSED_PROMPT"),
}));

jest.mock("@/app/api/gemini/itinerary-generator/lib/guaranteedJsonEngine", () => ({
  GuaranteedJsonEngine: {
    generateGuaranteedJson: jest.fn(),
  },
}));

jest.mock("@/app/api/gemini/itinerary-generator/lib/responseHandler", () => ({
  handleItineraryProcessing: jest.fn(),
}));

describe("ItineraryComposerAgent", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetStore();
  });

  const agent = new ItineraryComposerAgent();

  const baseSession = () =>
    createSession({
      userId: "user-1",
      prompt: "Plan",
      preferences: {
        interests: ["nature"],
        durationDays: 2,
        budget: "3000",
        pax: "2",
      },
      retrieval: {
        candidates: [],
        expandedQueries: [],
        coverageScore: 1,
        metadata: {
          sampleItinerary: {
            id: "sample",
            searchMetadata: {
              allowedActivities: [
                { title: "Boracay Island", image: "https://images.unsplash.com/photo-boracay" },
              ],
            },
          },
        },
      },
      context: {
        weather: { description: "clear", temperatureC: 22, raw: {} },
        peakHoursContext: "peak",
      },
    });

  it("composes itinerary using guaranteed engine", async () => {
    const session = baseSession();

    (GuaranteedJsonEngine.generateGuaranteedJson as jest.Mock).mockResolvedValue({ structured: true });
    (handleItineraryProcessing as jest.Mock).mockResolvedValue({ title: "Final" });

    const updated = await agent.execute(session);

    expect(buildDetailedPrompt).toHaveBeenCalled();
    expect(GuaranteedJsonEngine.generateGuaranteedJson).toHaveBeenCalledWith(
      "COMPOSED_PROMPT",
      expect.objectContaining({ id: "sample" }),
      expect.any(String),
      "peak",
      expect.any(String),
      session.id
    );
    expect(handleItineraryProcessing).toHaveBeenCalledWith(
      { structured: true },
      "Plan",
      2,
      "peak",
      expect.arrayContaining([expect.objectContaining({ title: "Boracay Island" })])
    );
    expect(updated.itinerary?.json).toEqual({ title: "Final" });
    expect(updated.status).toBe("completed");
  });

  it("composes free-form when the sample itinerary is missing", async () => {
    const session = baseSession();
    const broken = updateSession(session.id, {
      retrieval: {
        candidates: [],
        expandedQueries: [],
        coverageScore: 0,
        metadata: {},
      },
    });
    (GuaranteedJsonEngine.generateGuaranteedJson as jest.Mock).mockResolvedValue({ structured: true });
    (handleItineraryProcessing as jest.Mock).mockResolvedValue({ title: "Manila Free-form" });

    const updated = await agent.execute(broken);

    expect(GuaranteedJsonEngine.generateGuaranteedJson).toHaveBeenCalledWith(
      "COMPOSED_PROMPT",
      undefined,
      expect.any(String),
      "peak",
      expect.any(String),
      session.id
    );
    expect(handleItineraryProcessing).toHaveBeenCalledWith(
      { structured: true },
      "Plan",
      2,
      "peak",
      undefined
    );
    expect(updated.status).toBe("completed");
    expect(updated.itinerary?.json).toEqual({ title: "Manila Free-form" });
  });
});
