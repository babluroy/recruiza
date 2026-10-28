from app.graphs.screening.state import *
from langchain_openai import ChatOpenAI
from dotenv import load_dotenv
import os

load_dotenv()

llm = ChatOpenAI(
    model_name = "gpt-4.1-mini",
    temperature= 0.7,
    api_key=os.getenv("OPENAI_API_KEY")
)

# node 1 : extracts requirements from job description
def extractRequirements(state: RecruiterState):
    print(state)
    prompt = f"""
        Extract objective job requirements from this job description.
        Separate required skills from preferred skills.
        Do not invent requirements.
        Job Description: {state['jobDescription']}
    """
    result = llm.with_structured_output(JobRequirements).invoke(prompt)
    print(result)
    return {"jobRequirements": result}

# node 2 : evaluate candidate based on job requirements
def evaluateCandidate(state: CandidateEvaluation):
    print(state)
    
    

