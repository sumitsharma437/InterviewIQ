import { lazy, Suspense, useState } from 'react'
import Step1SetUp from '../components/Step1SetUp'
import Step2Interview from '../components/Step2Interview'
import Workspace from '../components/Workspace'
import { LoadingCards } from '../components/ui'

const Step3Report = lazy(() => import('../components/Step3Report'))

function InterviewPage() {
    const [step,setStep] = useState(1)
    const [interviewData,setInterviewData] = useState(null)

  return (
    <>
        {step===1 && (
            <Workspace><Step1SetUp onStart={(data)=>{
                setInterviewData(data);
            setStep(2)}}/></Workspace>
        )}

         {step===2 && (
            <Step2Interview interviewData={interviewData}
            onFinish={(report)=>{setInterviewData(report);
                setStep(3)
            }}
            />
        )}

          {step===3 && (
            <Workspace><Suspense fallback={<LoadingCards label="Loading interview report" />}><Step3Report report={interviewData}/></Suspense></Workspace>
        )}

      
    </>
  )
}

export default InterviewPage
