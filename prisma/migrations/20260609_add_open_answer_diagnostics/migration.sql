-- Expert rubrics for open-ended questions.
CREATE TABLE "QuestionRubric" (
    "id" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "keyConcepts" JSONB NOT NULL,
    "requiredElements" JSONB NOT NULL,
    "acceptedPhrasings" JSONB NOT NULL,
    "commonErrors" JSONB NOT NULL,
    "followupRules" JSONB NOT NULL,
    "minCompleteness" DOUBLE PRECISION NOT NULL DEFAULT 0.7,
    "requiresExpertReview" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuestionRubric_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "QuestionRubric_questionId_key" ON "QuestionRubric"("questionId");

ALTER TABLE "QuestionRubric"
ADD CONSTRAINT "QuestionRubric_questionId_fkey"
FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Diagnostic profile produced for an open-ended answer.
CREATE TABLE "AnswerDiagnosticProfile" (
    "id" TEXT NOT NULL,
    "answerId" TEXT NOT NULL,
    "revealedConcepts" JSONB NOT NULL,
    "missingElements" JSONB NOT NULL,
    "detectedErrors" JSONB NOT NULL,
    "detectedGaps" JSONB NOT NULL,
    "completenessScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "needsExpertReview" BOOLEAN NOT NULL DEFAULT false,
    "summary" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnswerDiagnosticProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AnswerDiagnosticProfile_answerId_key" ON "AnswerDiagnosticProfile"("answerId");

ALTER TABLE "AnswerDiagnosticProfile"
ADD CONSTRAINT "AnswerDiagnosticProfile_answerId_fkey"
FOREIGN KEY ("answerId") REFERENCES "CandidateAnswer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Saved explanation of the adaptive question choice inside a test session.
CREATE TABLE "AdaptiveChoiceHistory" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "chosenQuestionId" TEXT NOT NULL,
    "previousAnswerId" TEXT,
    "reason" TEXT NOT NULL,
    "topicMasteryValue" DOUBLE PRECISION,
    "detectedGap" TEXT,
    "chosenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdaptiveChoiceHistory_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "AdaptiveChoiceHistory"
ADD CONSTRAINT "AdaptiveChoiceHistory_sessionId_fkey"
FOREIGN KEY ("sessionId") REFERENCES "TestSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AdaptiveChoiceHistory"
ADD CONSTRAINT "AdaptiveChoiceHistory_chosenQuestionId_fkey"
FOREIGN KEY ("chosenQuestionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "AdaptiveChoiceHistory"
ADD CONSTRAINT "AdaptiveChoiceHistory_previousAnswerId_fkey"
FOREIGN KEY ("previousAnswerId") REFERENCES "CandidateAnswer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
