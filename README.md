# SkinSync – Personalized Skincare Assistant

## Project Overview

SkinSync is an AI-powered skincare assistant developed for the ARIN 121 final project at Queen's University. It is designed to help young adults and university students create personalized skincare routines based on their skin type, skincare concerns, allergies, sensitivities, existing products, and budget.

The application aims to make skincare more accessible and understandable by providing personalized recommendations, identifying potential ingredient conflicts, and minimizing unnecessary product purchases.

## Application Objectives

- Provide personalized and practical skincare guidance.
- Help users understand skincare ingredients and their purposes.
- Identify potential ingredient conflicts and irritation risks.
- Recommend products based on individual needs and financial constraints.
- Allow users to modify existing routines as their skincare needs change.

## Application Features

### Create a Skincare Routine

Generates personalized morning and evening skincare routines based on the user's skin profile, concerns, existing products, and preferences.

### Evaluate Existing Products

Evaluates skincare products and ingredients to identify their intended purpose, suitability, potential irritation risks, and compatibility with other products.

### Modify an Existing Routine

Allows users to adjust their existing skincare routines while preserving previously established information and unaffected recommendations.

### Additional Functionality

- Structured input forms with required and optional fields.
- Personalized morning and evening recommendations.
- Ingredient compatibility and safety warnings.
- Budget-conscious product recommendations.
- Conversation context retention.
- Follow-up questions and routine modifications.
- Downloadable skincare routines.
- Session reset functionality.
- Responsive and accessible user interface.

## System Prompt Development

SkinSync's system prompt was developed using Google AI Studio Playground. The prompt was organized into eight components:

1. Identity and Role
2. Application Context
3. Task and Objectives
4. Capabilities
5. Activity-Specific Instructions
6. Workflow
7. Constraints and Edge Cases
8. Response Requirements

The development process involved four Playground development cycles, followed by a fifth development cycle focused on the Build implementation.

| Version | Development Cycle | Development Focus |
|---|---|---|
| V1 | Initial Prompt | Establish application identity, objectives, capabilities, workflow, and constraints. |
| V2 | Cycle 1 | Improve input validation and distinguish required information from optional information. |
| V3 | Cycle 2 | Improve ingredient compatibility assessment and safety precautions. |
| V4 | Cycle 3 | Improve budget handling and prioritize existing skincare products. |
| V5 | Cycle 4 | Improve context retention and preserve unaffected routine recommendations. |
| Build Refinement | Cycle 5 | Evaluate and refine the application interface and functionality. |

Each system-prompt version is stored in the prompts directory to document the progression of the application.

## Build Implementation

SkinSync was implemented using Google AI Studio Build, with V5 serving as the foundation for the application's AI behaviour.

The application uses a structured interface rather than relying exclusively on a traditional chatbot. Users can select their skin type, skincare concerns, allergies, sensitivities, and optional preferences through dedicated input fields.

The interface uses a minimalist design with sage-green and cream colours, consistent typography, organized input forms, and clear navigation between the application's three primary activities.

The implementation is designed to combine structured user inputs with Gemini-generated responses to provide personalized skincare guidance.

## Technologies Used

- Google AI Studio Playground – System-prompt development and testing.
- Google AI Studio Build – Application development and interface refinement.
- Google Gemini – AI-powered skincare recommendations.
- React – Frontend application framework.
- TypeScript – Application development.
- CSS – Interface styling.
- Vite – Application build tooling.
- Node.js – Backend application functionality.
- GitHub – Version control and project documentation.

## Repository Structure

| File or Directory | Description |
|---|---|
| `prompts/V1.txt` | Initial system prompt. |
| `prompts/V2.txt` | Input validation and clarification revision. |
| `prompts/V3.txt` | Ingredient compatibility and safety revision. |
| `prompts/V4.txt` | Budget and product recommendation revision. |
| `prompts/V5.txt` | Context retention and routine modification revision. |
| `prompts/build-prompt.txt` | Instructions used to generate the application. |
| `prompts/refinement-prompt.txt` | Instructions used to refine the application. |
| `App.tsx` | Main React application. |
| `main.tsx` | React application entry point. |
| `index.css` | Application styling. |
| `index.html` | HTML entry point. |
| `server.ts` | Backend server implementation. |
| `package.json` | Project dependencies and scripts. |
| `bun.lock` | Dependency lock file. |
| `metadata.json` | Application metadata. |
| `tsconfig.json` | TypeScript configuration. |
| `vite.config.ts` | Vite configuration. |
| `.env.example` | Environment variable configuration template. |
| `.gitignore` | Git file exclusion configuration. |
| `README.md` | Project documentation. |

## Testing and Evaluation

The development and evaluation process focuses on the following scenarios:

- Normal skincare routine generation.
- Missing or incomplete required information.
- Potentially irritating skincare ingredient combinations.
- Budget restrictions and existing product preferences.
- Context retention during routine modification.
- Unsupported or conflicting user requests.
- Application navigation and input validation.
- Routine download functionality.

These scenarios are intended to evaluate whether the application follows its system instructions, handles incomplete information appropriately, and maintains consistent behaviour across different user requests.

## Application Access

Google AI Studio application link: [[[https://ai.studio/apps/a05ed4f3-2a47-454b-bf6b-d8fc3f05eccd]]]

SkinSync was developed using Google AI Studio Build. Public deployment through Google Cloud requires billing configuration because the current project is not eligible for the Starter Tier. A shared Google AI Studio application link may be used as an alternative, subject to accessibility and course submission requirements.

## Privacy and Safety

SkinSync is designed to request only information relevant to skincare recommendations. The application does not require unnecessary personal information.

API credentials should be stored securely through environment variables and must not be included in the public GitHub repository.

The application prioritizes ingredient safety, acknowledges uncertainty when product information is unavailable, and encourages users to seek professional guidance when appropriate.

## Limitations

- SkinSync provides educational skincare guidance and does not provide medical diagnoses or treatment.
- Recommendations depend on the accuracy of user-provided information.
- Product prices and formulations may change.
- Individual reactions to skincare ingredients may vary.
- AI-generated recommendations may contain inaccuracies.
- Application availability depends on Gemini API access and usage limits.
- The application cannot guarantee specific skincare results.

## Author

Jonathan Jacob and Eshal Nadeem

Queen's University

## Course Information

**Course:** ARIN 121

**Institution:** Queen's University

**Project:** Final Application Development Project

**Application Name:** SkinSync

**Year:** 2026
