export type LearningTopic = {
  id: string;
  title: string;
  description: string;
  order: number;
};

export const blockchainPath: LearningTopic[] = [
  {
    id: "foundations",
    title: "Blockchain Foundations",
    description:
      "Understand what a blockchain is and why decentralized networks exist.",
    order: 1,
  },
  {
    id: "blocks-transactions",
    title: "Transactions & Blocks",
    description:
      "Learn how transactions are grouped, verified, and recorded.",
    order: 2,
  },
  {
    id: "consensus",
    title: "Consensus Mechanisms",
    description:
      "Discover how blockchain participants agree on the state of the network.",
    order: 3,
  },
  {
    id: "proof-work-stake",
    title: "Proof of Work & Proof of Stake",
    description:
      "Compare two major approaches to securing blockchain networks.",
    order: 4,
  },
  {
    id: "real-world",
    title: "Real-World Applications",
    description:
      "Explore how blockchain technology is used beyond the basics.",
    order: 5,
  },
];
