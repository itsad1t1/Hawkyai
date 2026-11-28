CREATE TABLE IF NOT EXISTS hawky_questions (
    sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    subject text NOT NULL,
    event uuid NOT NULL,
    conversation uuid NOT NULL,
    question text NOT NULL CHECK (length(question) BETWEEN 1 AND 300),
    asked_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (subject, event)
);
CREATE INDEX IF NOT EXISTS hawky_questions_account_conversation
    ON hawky_questions (subject, conversation, sequence);

CREATE TABLE IF NOT EXISTS hawky_decisions (
    sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    subject text NOT NULL,
    event uuid NOT NULL,
    finding text NOT NULL CHECK (finding IN ('fit', 'capacity', 'listing')),
    decision text CHECK (decision IN ('Approved', 'Rejected')),
    decided_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (subject, event)
);
CREATE INDEX IF NOT EXISTS hawky_decisions_account_finding
    ON hawky_decisions (subject, finding, sequence DESC);
